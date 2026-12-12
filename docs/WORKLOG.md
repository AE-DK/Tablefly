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

## 2026-12-12 15:03 · Abdulcelil Sekerci · TAB-6 – Sted opretter selv en konto
**Status:** I gang
**Branch:** TAB-6-venue-signup
**Ændret:** Login og kontooprettelse for steder. Tabellen `session` og migration `0001`. `src/lib/auth/` (argon2-hashing, databasesessioner, `requireStaffUser()`), `src/lib/db/staff.ts` (opret sted og bruger i én transaktion). Sider `/signup`, `/login` og `/overview` med Server Actions i `src/app/(staff)/actions.ts`. Ny pakke `argon2`. Ny `docs/ARKITEKTUR.md` med vores arkitekturvalg.
**Acceptkriterier:**
- [x] Stedet kan oprette sig med navn, e-mail og adgangskode
- [x] Stedet kan tage løsningen i brug uden at kontakte os
- [ ] Et sted kan kun se og ændre sine egne quizzer, borde og resultater (N4): reglen findes i `requireStaffUser()`, men der er endnu ingen quizzer eller borde at beskytte
- [ ] Kun indlogget quizmaster på stedets konto kan oprette og styre quizzer (N4): afventer, at quizzer findes (TAB-8)
**Til makker:** Kør `npm install` (ny pakke `argon2`) og `npm run db:migrate` (ny tabel `session`). Brug `requireStaffUser()` i alle personalesider, og find stedet derfra, aldrig fra klienten. Læs `docs/ARKITEKTUR.md`.
**Opfølgning:** Oprettet TAB-62 (mailbekræftelse via SMTP, samme besked ved oprettelse uanset om e-mailen findes, begrænsning af loginforsøg, ens svartid ved login og oprydning af udløbne sessioner). I dag afslører oprettelsen, at en e-mail er i brug, og login er en smule hurtigere for en ukendt e-mail.

## 2026-12-05 11:19 · Abdulcelil Sekerci · TAB-6 – Sted opretter selv en konto (kun databaseopsætning)
**Status:** I gang
**Branch:** TAB-6-venue-signup
**Ændret:** Opsat PostgreSQL via Docker Compose (`compose.yaml`) og Drizzle ORM (`drizzle.config.ts`, `src/lib/db/index.ts`). Skema med kun `venue` og `staff_user`, som TAB-6 skal bruge, og første migration i `drizzle/`. Nye scripts: `npm run db:generate` og `npm run db:migrate`. Nye pakker: `drizzle-orm`, `pg`, `drizzle-kit`, `@types/pg`.
**Acceptkriterier:** Ikke kendt endnu. Selve kontooprettelse (formular, validering, hashing, session) er ikke lavet.
- [ ] Sted kan oprette en konto
**Til makker:** Kør `docker compose up -d`, opret `.env.local` med `DATABASE_URL=postgres://tablefly:tablefly@localhost:5432/tablefly` og kør `npm run db:migrate`. Ny `npm install` er nødvendig.
**Opfølgning:** Vælg bcrypt eller argon2 til adgangskoder, før kontooprettelse laves. Resten af datamodellen oprettes i de tickets, der bruger den.
