# Worklog – Tablefly

Fælles log for begge udviklere. Nyeste post øverst, én post pr. push.

<!-- Skabelon – kopier og udfyld:
## ÅÅÅÅ-MM-DD TT:MM · Navn · TAB-xx – Titel på historien
**Status:** I gang / Færdig / Blokeret
**Branch:** TAB-xx-kort-navn
**Ændret:** hvilke dele af koden og hvorfor, kort
**Acceptkriterier:**
- [x] opfyldt kriterie
- [ ] ikke opfyldt endnu
**Til makker:** fx skemaændring, ny miljøvariabel, noget der skal køres
**Opfølgning:** ting uden for ticketen, som bør laves senere
-->

## 2026-12-05 11:19 · Abdulcelil Sekerci · TAB-6 – Sted opretter selv en konto (kun databaseopsætning)
**Status:** I gang
**Branch:** TAB-6-venue-signup
**Ændret:** Opsat PostgreSQL via Docker Compose (`compose.yaml`) og Drizzle ORM (`drizzle.config.ts`, `src/lib/db/index.ts`). Skema med kun `venue` og `staff_user`, som TAB-6 skal bruge, og første migration i `drizzle/`. Nye scripts: `npm run db:generate` og `npm run db:migrate`. Nye pakker: `drizzle-orm`, `pg`, `drizzle-kit`, `@types/pg`.
**Acceptkriterier:** Ikke kendt endnu. Selve kontooprettelse (formular, validering, hashing, session) er ikke lavet.
- [ ] Sted kan oprette en konto
**Til makker:** Kør `docker compose up -d`, opret `.env.local` med `DATABASE_URL=postgres://tablefly:tablefly@localhost:5432/tablefly` og kør `npm run db:migrate`. Ny `npm install` er nødvendig.
**Opfølgning:** Vælg bcrypt eller argon2 til adgangskoder, før kontooprettelse laves. Resten af datamodellen oprettes i de tickets, der bruger den.
