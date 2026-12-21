# Worklog – Tablefly Quiz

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

## 2026-12-13 23:00 · Abdulcelil Sekerci · TAB-69 – Rettelse af Indstillinger i produktion
**Status:** I gang
**Branch:** TAB-69-fix-settings-redirect
**Ændret:** To fejl fundet på den rigtige server (tablefly.projekter.tech). (1) Efter "Bekræft for hele stedet" blev stedet i Indstillinger i stedet for at gå til oversigten. Årsagen var `new Date()` i `getCurrentStaffUser` (`src/lib/auth/session.ts`): Next afviser et tidsstempel i en side, der forudgenereres (forhåndshentning), og loggen viste fejlen "unstable value `new Date()` while prerendering" for `/overview`, `/settings`, `/tables` og `/tables/print`. Jeg fandt den præcise linje ved at slå fejlens placering op i det byggede billede. Nu læser databasen uret (`now() at time zone 'utc'`), så siderne kan forudgenereres. (2) Indstillinger viste det gamle design, når man kom tilbage efter at have gemt. Årsagen var vores eget `useEffect([current])` i `design-picker.tsx`: når det gemte design ændrede sig, kørte oprydningen og satte valget tilbage til det gamle. Nu er valget `null`, indtil man prøver et design (`tried ?? current`), så et nyt gemt design aldrig kan overskrives, og oprydningen kører kun, når siden forlades. Ingen nye pakker og ingen skemaændringer.
**Acceptkriterier:** (rettelse, ingen nye kriterier)
- [x] Siderne giver ikke længere `new Date()`-fejlen (afprøvet mod produktionsbilledet lokalt med en login-cookie: personalesiderne svarer, en udløbet session afvises, en frisk session accepteres, og loggen har 0 fejl)
- [ ] Efter gem sendes stedet til oversigten, og Indstillinger viser det gemte design bagefter (kan kun ses i en browser: skal afprøves på tablefly.projekter.tech efter deploy)
**Til makker:** Intet skal køres. Tidsstempler i sider, der bliver vist (ikke i handlinger), skal komme fra databasen eller stå efter `await connection()`, ellers fejler siden i produktion, men ikke i `npm run dev`.
**Opfølgning:** Jeg kunne ikke fremprovokere selve forhåndshentningen uden en browser, så sammenhængen mellem fejlen og den manglende omdirigering er en vurdering, ikke bevist. Aktiveringssiden og `verification.ts` bruger `new Date()` i handlinger, og det er ikke et problem.

## 2026-12-13 21:00 · Abdulcelil Sekerci · TAB-79 – Hosting på Azure-VM med Dokploy og CI/CD (Dockerfile)
**Status:** I gang
**Branch:** TAB-79-dockerfile
**Ændret:** Ny `Dockerfile` (to trin, `node:24-bookworm-slim`, kører som `node`) og `.dockerignore`, så Dokploy ikke længere bruger Nixpacks. Det første build i Dokploy fejlede, fordi Nixpacks valgte Node 18 (Next 16 kræver 20.9 eller nyere, og argon2 kunne ikke bygges). `package.json` har fået `engines` (Node 22 eller nyere). Migrationer kører ved opstart (`npm run db:migrate && npm start`). Beslutning 17 i `docs/ARKITEKTUR.md`. Appens kode og pakker er uændrede. Billedet er bygget og afprøvet lokalt mod en tom database: migrationerne kørte, og `/login`, `/signup` og `/play/...` svarede 200.
**Acceptkriterier:**
- [x] Beslutning 16 og 17 står i `docs/ARKITEKTUR.md`
- [x] Workflow der kører lint og build på pull requests
- [ ] Applikationen kører på VM'en bag HTTPS med miljøvariabler i Dokploy (VM, Dokploy og domæner er sat op, men appen er ikke deployet endnu)
- [x] Migrationer køres ved deploy og er beskrevet (ved opstart af containeren, afprøvet lokalt)
- [ ] Daglig backup af databasen, og gendannelse er afprøvet
- [ ] Måling af samtidige forbindelser og svartid (N6) er noteret
**Til makker:** Intet skal køres. Efter merge skifter vi Dokploy til byggetype Dockerfile. Skriver I nye afhængigheder, der skal bygges native, virker de på Debian (glibc).
**Opfølgning:** Cloudflare lukker en forbindelse efter cirka 100 sekunder uden data, så SSE i `lib/realtime` skal sende et heartbeat (fx `: ping`) hvert 20.-30. sekund (TAB-15). Billedet kan blive mindre med `output: "standalone"`, hvis det bliver et problem. Byggetid og hukommelse på VM'en med 1 GiB er endnu ikke målt.

## 2026-12-12 19:00 · Abdulcelil Sekerci · TAB-79 – Hosting på Azure-VM med Dokploy og CI/CD
**Status:** I gang
**Branch:** TAB-79-hosting-cicd
**Ændret:** Beslutning 16 i `docs/ARKITEKTUR.md` (Azure-VM med Dokploy, database på samme VM, én instans, fravalgte alternativer og vejen til skalering). Ny GitHub Actions-workflow `.github/workflows/ci.yml`, som kører `npm run lint` og `npm run build` på pull requests og på `main`. Ingen ændringer i appens kode og ingen nye pakker.
**Acceptkriterier:**
- [x] Beslutning 16 står i `docs/ARKITEKTUR.md` (med `[TO FILL IN]` til kilde for fokusgruppens ønske, forventet belastning og backupsted)
- [x] Workflow der kører lint og build på pull requests (først bevist, når den har kørt på GitHub)
- [ ] Applikationen kører på VM'en bag HTTPS med miljøvariabler i Dokploy
- [ ] Migrationer køres ved deploy, og fremgangsmåden er beskrevet
- [ ] Daglig backup af databasen, og gendannelse er afprøvet
- [ ] Måling af samtidige forbindelser og svartid (N6) er noteret
**Til makker:** Intet skal køres. Når workflowen er merget, kører den på jeres pull requests. Realtid skal bag en lille grænseflade i `src/lib/realtime` (`publish` og `subscribe` pr. quizaften), når TAB-15 bygges.
**Opfølgning:** VM, Dokploy, domæne, HTTPS, backup og måling mangler og laves sammen med Abdulcelil i Azure. Kanaler i hukommelsen skal ryddes op, når en quizaften slutter.

## 2026-12-12 18:40 · Abdulcelil Sekerci · TAB-69 – Som sted vil jeg vælge et design til mine skærme
**Status:** I gang
**Branch:** TAB-69-venue-design
**Ændret:** De 10 designs som faste sæt designvariabler i `src/lib/designs.ts`, med `isDesignId` (serverens tjek) og `resolveDesign`. Kolonnen `venue.design` (migration `0004`, `null` = ikke valgt). `DesignStyle` (`src/components/design-style.tsx`) lægger det valgte design på siden. Nyt `(staff)/layout.tsx` gør det for alle personalesider, og `/play/[token]` gør det for gæster. Ny side `/settings` (Indstillinger) med valg af design og forhåndsvisning med de rigtige komponenter (`design-picker.tsx`), Server Actions `saveDesign` og `skipDesign` og `src/lib/db/venue.ts`. Første gang efter aktivering sendes stedet fra `/overview` til `/settings`, hvor valget kan springes over (så bruges "Ren og neutral"). `getCurrentStaffUser` returnerer nu også `venueDesign`. Nye knapper: `buttonClass` i `button.tsx`, `ButtonLink` og `icons.tsx` i `src/components`. Oversigten, `/tables` og printsiden bruger nu `ButtonLink` i stedet for tekstlinks (det hører strengt til TAB-68 og TAB-7, men er med her efter ønske). `PageShell` har fået en valgfri `wide`. `docs/ARKITEKTUR.md` har fået beslutning 15. Ingen nye pakker.
**Acceptkriterier:**
- [x] Stedet kan vælge mellem 10 designs og se en forhåndsvisning, før valget gemmes (valg og gem afprøvet mod serveren; udseendet af forhåndsvisningen er ikke set i en browser endnu)
- [x] Første gang stedet logger ind efter aktivering, tilbydes valget. Stedet kan springe over, og så bruges "Ren og neutral"
- [x] Stedet kan altid ændre designet under Indstillinger
- [ ] Designet bruges på stedets egne sider, holdenes skærme og storskærmen: delvist. Stedets sider og `/play/[token]` er lavet. Storskærmen findes først med TAB-48
- [x] Et sted kan kun se og ændre sit eget design (N4): stedet kommer altid fra `requireStaffUser()`, og et andet steds design er upåvirket (afprøvet)
- [x] Serveren afviser et design, der ikke findes (afprøvet med et opdigtet id)
**Til makker:** Kør `npm run db:migrate` (ny kolonne `venue.design`). Eksisterende steder har `null` og tilbydes valget næste gang, de åbner oversigten. Nye gæstesider og storskærm skal sætte `<DesignStyle design={resolveDesign(venueDesign)} />`, så stedets design vises.
**Opfølgning:** Skrifttyper, glød, tykke kanter og farveforløb fra skitserne er udeladt. Kontrasten i de mørke designs er kun bedømt med øjet og ikke målt. TAB-18 (stedets logo) hører sammen med designet.

## 2026-12-12 17:50 · Abdulcelil Sekerci · TAB-12 – Som hold vil vi kunne være med ved at scanne bordets QR-kode
**Status:** I gang
**Branch:** TAB-12-join-via-qr
**Ændret:** Siden `/play/[token]` (`src/app/play/[token]/page.tsx`): finder bordet ud fra tokenet i QR-koden og viser bordets og stedets navn og en besked om, at quizzen ikke er startet. Et ugyldigt eller ukendt token giver samme pæne fejlside, og tokenets format tjekkes, før databasen bruges. Ny forespørgsel `findTableByToken` i `src/lib/db/tables.ts`, der kun returnerer bord- og stednavn. Ingen skemaændring og ingen nye pakker.
**Acceptkriterier:**
- [ ] Holdet kommer med i quizzen ved at scanne bordets QR-kode: delvist. Scanningen finder bordet, men der findes endnu ingen quizaftener (TAB-14) og hold (`Team`, TAB-16/TAB-17) at komme ind i
- [x] Det virker i browseren på en almindelig smartphone, uden app (N1): afprøvet ved at scanne en printet QR-kode med en rigtig telefon
- [x] Holdet skal ikke oprette en profil eller opgive personoplysninger (N3): siden kræver intet login og stiller ingen spørgsmål
**Til makker:** Ingen migration og ingen nye pakker.
**Opfølgning:** Når `QuizNight` findes (TAB-14), skal scanningen oprette et `Team` (unikt på `quiz_night_id` + `table_id`) og gemme en cookie, så holdet kan komme tilbage (TAB-16, TAB-17). Lokalt skal `APP_URL` være computerens adresse på wifi, for at en telefon kan åbne QR-koden.

## 2026-12-12 17:05 · Abdulcelil Sekerci · TAB-7 – Som sted vil jeg kunne oprette mine borde og printe en QR-kode til hvert bord
**Status:** Færdig
**Branch:** TAB-7-tables-qr
**Ændret:** Tabellen `table` (`venueTable` i koden) med unikt bordnavn pr. sted og tilfældigt `qr_token`, migration `0003`. `src/lib/db/tables.ts` (list og opret), `src/lib/qr.ts` (QR som SVG). Siderne `/tables` (opret og se borde) og `/tables/print` (to størrelser: stor, én QR-kode pr. A4-side, og lille, mange kort pr. side til en bordholder) med Server Action i `src/app/(staff)/tables/actions.ts`. Stedet kommer altid fra `requireStaffUser()`. Link fra oversigten. Ny pakke `qrcode` og `@types/qrcode` (godkendt). `docs/ARKITEKTUR.md` har fået beslutning 14.
**Acceptkriterier:**
- [x] Stedet kan oprette sine borde (afprøvet: oprette, samme navn to gange afvises, tomt navn afvises)
- [x] Hvert bord får sin egen unikke QR-kode (32 tegn token, unik i databasen)
- [x] Stedet kan printe QR-koderne (begge størrelser prøvet i printdialogen i en rigtig browser)
**Til makker:** Kør `npm install` og `npm run db:migrate` (ny tabel `table`). QR-koderne peger på `APP_URL/play/<token>`, og siden `/play/[token]` findes først med TAB-12.
**Opfølgning:** Bordets token kan ikke fornyes, og borde kan ikke omdøbes eller slettes. Det kræver ikke kravene endnu. N4-kriteriet på TAB-6/TAB-24 er nu afprøvet for borde: et andet sted ser ingen af bordene.

## 2026-12-12 16:37 · Abdulcelil Sekerci · TAB-68 – Som sted vil jeg have, at Tablefly ser pænt ud og er nemt at bruge
**Status:** Færdig
**Branch:** TAB-68-design-system
**Ændret:** Designsystem i "Ren og neutral": designvariabler (`--ds-*`) og Tailwind-navne i `src/app/globals.css`, mørk tilstand fjernet. Nye komponenter i `src/components`: `button`, `field`, `card`, `notice`, `text-link` og `page-shell`. De fem personalesider (opret konto, log ind, aktiver, send igen, oversigt) bruger nu komponenterne, med pæn animation (slået fra for dem, der har slået animation fra), 44 px trykflader og 16 px tekst i felter. `docs/ARKITEKTUR.md` har fået beslutning 13. Appens navn er "Tablefly Quiz" (sidens titel, øverst på siderne, i aktiveringsmails, `CLAUDE.md` og overskrifter i `docs/`; afsendernavnet i `MAIL_FROM` i `.env.example`). Pakke-, mappe- og repo-navne er uændrede. Ingen nye pakker. Ny `CLAUDE.md` med vores fælles regler (fandtes ikke i repoet før), med forældede linjer rettet og en ny regel om, at Claude aldrig står som medforfatter.
**Acceptkriterier:**
- [x] Alle personalesider bruger det samme designsystem (forsiden `/` er stadig Next.js' standardside, den er ikke en personaleside)
- [x] Standarddesignet er "Ren og neutral"
- [x] Siderne er læsbare og nemme at bruge på en almindelig smartphone (N1): kontrolleret i 390 px bredde i Chrome og prøvet på en rigtig telefon
- [x] Designet er bygget af få designvariabler, så et andet design kan skiftes ind uden at ændre siderne
**Til makker:** Hent `CLAUDE.md`, så din Claude kender reglerne (inkl. ingen `Co-Authored-By`). Brug komponenterne i `src/components` og klasserne `bg-page`, `bg-card`, `text-ink`, `text-muted`, `bg-accent`, `text-on-accent`, `border-field-border` og `text-danger` i nye sider. Brug ikke rå farver.
**Opfølgning:** Forsiden `/` er stadig Next.js' standardside. Svarmuligheder, tidslinje og stillingstabel til hold- og storskærm skal laves, når de sider bygges (TAB-12, TAB-48). TAB-69 udvider variablerne, så de dækker de 10 designs.

## 2026-12-12 15:57 · Abdulcelil Sekerci · TAB-62 – Som sted vil jeg bekræfte min e-mail, før min konto kan bruges
**Status:** Færdig
**Branch:** TAB-62-email-verification (bygger oven på TAB-6-venue-signup)
**Ændret:** Mailbekræftelse ved oprettelse: `email_verified_at` på `staff_user`, tabellen `email_verification_token` og migration `0002`. `src/lib/mail/` (nodemailer), `src/lib/auth/verification.ts`, `token.ts` (fælles token-hjælpere, også brugt af sessioner) og `rate-limit.ts`. Sider `/activate` og `/resend`. Oprettelsen svarer ens uanset om e-mailen findes. Login afviser ikke-aktiverede konti, begrænser forsøg (5 pr. 15 min) og tager lige lang tid for ukendte e-mails. Udløbne sessioner ryddes ved login. Mailpit tilføjet i `compose.yaml`. `.env.example` tilføjet. Ny pakke `nodemailer` og `@types/nodemailer`. `docs/ARKITEKTUR.md` har fået beslutning 10–12.
**Acceptkriterier:**
- [x] Stedet får en mail med et aktiveringslink, når det opretter sig
- [x] Stedet kan ikke logge ind, før kontoen er aktiveret
- [x] Oprettelsen giver samme besked, uanset om e-mailen allerede har en konto
- [x] Stedet kan få tilsendt aktiveringslinket igen
- [x] Login er beskyttet mod gæt (forsøg begrænses, ens svartid)
- [x] Udløbne sessioner ryddes op
**Til makker:** Kør `npm install`, `docker compose up -d` (starter nu også Mailpit) og `npm run db:migrate`. Kopiér `.env.example` til `.env.local` (ny: `APP_URL`, `SMTP_*`, `MAIL_FROM`). Mails læses på http://localhost:8025. Konti oprettet før denne ændring er ikke aktiveret: brug `/resend`.
**Opfølgning:** Afsendelse via Brevo er ikke prøvet. Der skal bruges Brevos SMTP-oplysninger og en verificeret afsenderadresse i produktionens miljøvariabler [TO FILL IN]. Begrænsningen af forsøg ligger i hukommelsen og nulstilles ved genstart. Mailene er almindelig tekst. Der er ikke lavet nulstilling af glemt adgangskode.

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
