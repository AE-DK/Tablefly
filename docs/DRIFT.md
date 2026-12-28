# Drift: backup og gendannelse

Gælder produktion (Azure-VM med Dokploy, se beslutning 16 i `ARKITEKTUR.md`). Alt køres på VM'en over SSH.

## Backup
- Et cron-job (`/etc/cron.d/tablefly-backup`) kører `/usr/local/bin/tablefly-backup` hver nat kl. 03:15 UTC. Scriptet ligger i repoet som `scripts/ops/backup-db.sh`.
- Dumps ligger i `/var/backups/tablefly/` som `tablefly-<tidspunkt>.dump` (pg_dump, custom-format) og kan kun læses af root, fordi de indeholder e-mails og password-hashes. Dumps ældre end 14 dage slettes.
- Loggen ligger i `/var/log/tablefly-backup.log`. Hver kørsel skriver én linje, `OK: ...` eller `ERROR: ...`.
- Tjek, at det kører: `sudo tail -3 /var/log/tablefly-backup.log` og `sudo ls -lt /var/backups/tablefly | head`.
- Tag en backup med det samme: `sudo /usr/local/bin/tablefly-backup`.
- Opdaterer man scriptet i repoet, skal det kopieres til VM'en igen: `sudo install -m 750 backup-db.sh /usr/local/bin/tablefly-backup`.

## Afprøv en backup (rører ikke den rigtige database)
`sudo /usr/local/bin/tablefly-restore-test` gendanner den nyeste backup i en midlertidig database, sammenligner antal rækker i alle tabeller med den rigtige og sletter den midlertidige igen. Gør det jævnligt og altid efter en ændring af backupscriptet.

## Gendan den rigtige database (efter en fejl eller sletning)
Det overskriver alt, der er skrevet siden backuppen. Tag først en ny backup af det, der er, hvis databasen stadig virker.

1. Find dumpet: `sudo ls -lt /var/backups/tablefly`.
2. Stop appen, så ingen skriver: `sudo docker service scale tablefly-app-vklxt0=0`.
3. Find databasecontaineren: `C=$(sudo docker ps --filter name=tablefly-psql --format '{{.Names}}' | head -1)`.
4. Slet og opret databasen: `sudo docker exec $C sh -c 'psql -U "$POSTGRES_USER" -d postgres -c "drop database $POSTGRES_DB" -c "create database $POSTGRES_DB"'`.
5. Gendan: `sudo docker exec -i $C sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --exit-on-error' < /var/backups/tablefly/<fil>.dump`.
6. Start appen: `sudo docker service scale tablefly-app-vklxt0=1`. Appen kører `db:migrate` ved opstart, så et ældre dump får de nyere migrationer.
7. Tjek `https://tablefly.projekter.tech/login` og quizzernes data.

Trin 4 til 6 er ikke kørt på produktion. Trin 5 er afprøvet i `tablefly-restore-test`, som bruger samme `pg_restore` på en midlertidig database.

## Kopi uden for VM'en (Azure Blob Storage)
- Efter hver backup uploader scriptet dumpet til containeren `db-backups` på storage-kontoen `tableflyquizstorage` (Norway East). En lifecycle-regel i Azure sletter filer efter 30 dage.
- Uploaden bruger `BLOB_SAS_URL` fra `/etc/tablefly-backup.env` (kun root kan læse den). URL'en er en adgangsnøgle og må aldrig stå i repoet eller i en chat. Tokenen må kun tilføje og skrive, så den kan ikke læse eller slette gamle backups.
- **Tokenen udløber 31. januar 2027.** Derefter giver loggen `ERROR: the upload to Blob Storage failed`. Lav en ny i portalen (containeren `db-backups` → Shared access tokens, kun Add, Create og Write, kun HTTPS, uden IP-begrænsning) og læg den i filen. Den kan ikke IP-låses, fordi VM'en og kontoen ligger i samme region (Azure ser VM'ens private adresse, og så afvises tokenen med `AuthorizationFailure`).
- Hent en backup: åbn containeren i portalen, vælg filen og tryk Download. Læg den på VM'en og følg gendannelsestrinene ovenfor.
- En mislykket upload sletter ikke den lokale backup. Scriptet afslutter med fejl, og fejlen står i loggen.

## Kendt svaghed
Der er ingen besked, hvis cron-kørslen eller uploaden fejler. Man skal selv kigge i loggen (`sudo tail /var/log/tablefly-backup.log`).
