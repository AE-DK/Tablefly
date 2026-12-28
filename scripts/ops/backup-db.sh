#!/usr/bin/env bash
# Daily backup of the Tablefly database (TAB-79). Runs on the VM, started by cron.
#
# It dumps the database inside the Postgres container with pg_dump (custom format,
# compressed), checks that the file can be read, and deletes dumps older than
# KEEP_DAYS. The dump holds personal data (e-mails and password hashes of the staff),
# so the folder and the files are readable by root only.
#
# Copy outside the VM: if BLOB_ENV_FILE exists and sets BLOB_SAS_URL, every new dump is
# also uploaded to Azure Blob Storage. The URL is a secret (a SAS token that may only
# add and write blobs), so it lives in that file on the VM, readable by root only, and
# never in the repository. Without the file, only the local copy is made.
#
# Settings can be changed with environment variables:
#   CONTAINER_FILTER  part of the Postgres container's name   (default: tablefly-psql)
#   BACKUP_DIR        where the dumps are kept                (default: /var/backups/tablefly)
#   KEEP_DAYS         how many days a dump is kept            (default: 14)
#   BLOB_ENV_FILE     file that sets BLOB_SAS_URL             (default: /etc/tablefly-backup.env)
set -euo pipefail

CONTAINER_FILTER="${CONTAINER_FILTER:-tablefly-psql}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/tablefly}"
KEEP_DAYS="${KEEP_DAYS:-14}"
BLOB_ENV_FILE="${BLOB_ENV_FILE:-/etc/tablefly-backup.env}"

container="$(docker ps --filter "name=${CONTAINER_FILTER}" --format '{{.Names}}' | head -n 1)"
if [ -z "$container" ]; then
  echo "$(date -u +%FT%TZ) ERROR: no running container matches '${CONTAINER_FILTER}'" >&2
  exit 1
fi

umask 077
mkdir -p "$BACKUP_DIR"
file="${BACKUP_DIR}/tablefly-$(date -u +%Y%m%dT%H%M%SZ).dump"

# Written to a temporary name first, so a half-written dump never looks like a backup
# (the user and database name come from the container's own environment, so no
# password is needed here)
docker exec "$container" sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner' > "${file}.tmp"

# An empty or broken file is an error, not a backup
if ! docker exec -i "$container" pg_restore --list < "${file}.tmp" > /dev/null; then
  rm -f "${file}.tmp"
  echo "$(date -u +%FT%TZ) ERROR: the dump could not be read back" >&2
  exit 1
fi
mv "${file}.tmp" "$file"

find "$BACKUP_DIR" -name 'tablefly-*.dump' -mtime "+${KEEP_DAYS}" -delete

echo "$(date -u +%FT%TZ) OK: $(basename "$file") $(du -h "$file" | cut -f1), $(find "$BACKUP_DIR" -name 'tablefly-*.dump' | wc -l | tr -d ' ') kept"

# The copy outside the VM. The local backup is already safe, so a failed upload is
# reported as an error but does not remove anything.
if [ -f "$BLOB_ENV_FILE" ]; then
  # shellcheck disable=SC1090
  . "$BLOB_ENV_FILE"
fi
if [ -n "${BLOB_SAS_URL:-}" ]; then
  # BLOB_SAS_URL is "<container url>?<sas token>". The blob name goes between the two.
  target="${BLOB_SAS_URL%%\?*}/$(basename "$file")?${BLOB_SAS_URL#*\?}"
  # --fail turns an HTTP error into a non-zero exit, and curl's own message does not
  # contain the URL, so the token does not end up in the log. Azure answers 201.
  if curl --fail --silent --show-error --max-time 120 \
    -X PUT -H "x-ms-blob-type: BlockBlob" -T "$file" "$target" > /dev/null; then
    echo "$(date -u +%FT%TZ) OK: uploaded $(basename "$file") to Blob Storage"
  else
    echo "$(date -u +%FT%TZ) ERROR: the upload to Blob Storage failed" >&2
    exit 1
  fi
else
  echo "$(date -u +%FT%TZ) NOTE: no BLOB_SAS_URL, so there is no copy outside the VM"
fi
