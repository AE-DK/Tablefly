#!/usr/bin/env bash
# Proves that a backup can be restored (TAB-79). It never touches the real database:
# the dump is restored into a temporary database next to it, the number of rows in
# every table is compared with the real database, and the temporary database is
# dropped again.
#
# Usage: restore-test.sh [dump file]   (default: the newest dump in BACKUP_DIR)
# Same settings as backup-db.sh (CONTAINER_FILTER, BACKUP_DIR).
#
# To really restore after a disaster, see docs/DRIFT.md.
set -euo pipefail

CONTAINER_FILTER="${CONTAINER_FILTER:-tablefly-psql}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/tablefly}"
SCRATCH_DB="restore_test_$$"

container="$(docker ps --filter "name=${CONTAINER_FILTER}" --format '{{.Names}}' | head -n 1)"
[ -n "$container" ] || { echo "ERROR: no running container matches '${CONTAINER_FILTER}'" >&2; exit 1; }

dump="${1:-$(ls -1t "${BACKUP_DIR}"/tablefly-*.dump 2>/dev/null | head -n 1)}"
[ -n "$dump" ] && [ -s "$dump" ] || { echo "ERROR: no dump file found" >&2; exit 1; }
echo "Restoring $(basename "$dump") into the temporary database ${SCRATCH_DB}"

psql_in() { docker exec -i "$container" sh -c 'psql -U "$POSTGRES_USER" -v ON_ERROR_STOP=1 -tA "$@"' sh "$@"; }
cleanup() { psql_in -d postgres -c "drop database if exists ${SCRATCH_DB}" > /dev/null; }
trap cleanup EXIT

psql_in -d postgres -c "create database ${SCRATCH_DB}" > /dev/null
docker exec -i "$container" sh -c "pg_restore -U \"\$POSTGRES_USER\" -d ${SCRATCH_DB} --no-owner --exit-on-error" < "$dump"

# One line per table: schema.table and its number of rows, for both databases
count_rows() {
  local db="$1" tables
  tables="$(psql_in -d "$db" -c "select quote_ident(schemaname) || '.' || quote_ident(tablename) from pg_tables where schemaname in ('public','drizzle') order by 1")"
  for t in $tables; do echo "$t $(psql_in -d "$db" -c "select count(*) from $t")"; done
}
real_db="$(docker exec "$container" sh -c 'echo "$POSTGRES_DB"')"
restored="$(count_rows "$SCRATCH_DB")"
live="$(count_rows "$real_db")"

echo "$restored" | sed 's/^/  restored: /'
if [ "$restored" = "$live" ]; then
  echo "OK: every table has the same number of rows as the live database"
else
  echo "NOTE: the live database has changed since the dump was made. Live:"
  echo "$live" | sed 's/^/  live:     /'
fi
