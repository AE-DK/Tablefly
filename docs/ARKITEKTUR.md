# Arkitekturbeslutninger – Tablefly

Hver beslutning har samme opbygning: **Valg**, **Alternativer vi fravalgte**, **Hvorfor** og **Konsekvens**.
Tilføj en ny beslutning nederst, når vi vælger noget, der er svært at ændre senere.

## 1. Én samlet Next.js-applikation (monolit)
**Valg:** Frontend og backend i ét Next.js-projekt, kørt som én instans.
**Alternativer:** Adskilt frontend og API-server. Mikroservices.
**Hvorfor:** Det er det enkleste at bygge, køre og forklare. Vi er to udviklere og har ét hosting-sted (Dokploy på egen VPS).
**Konsekvens:** SSE-kanalerne ligger i serverens hukommelse, så vi kan kun køre én instans. Skal løsningen skalere til flere instanser, skal realtid flyttes til fx Redis. Det er uden for denne opgave.

## 2. PostgreSQL og Drizzle ORM
**Valg:** PostgreSQL som database. Drizzle ORM til adgang og migrationer.
**Alternativer:** Prisma. Rå SQL med `pg`.
**Hvorfor:** Drizzle giver typer uden `any`, og skemaet står i TypeScript. SQL'en er let at se, og den sammensatte fremmednøgle på `Answer` kan udtrykkes direkte.
**Konsekvens:** Migrationer genereres med `npm run db:generate` og køres med `npm run db:migrate`.

## 3. Lokal udvikling med Docker Compose
**Valg:** `compose.yaml` starter Postgres. `DATABASE_URL` ligger i `.env.local`.
**Alternativer:** Postgres installeret direkte på hver maskine.
**Hvorfor:** Begge udviklere får præcis samme opsætning med én kommando.
**Konsekvens:** Docker skal være installeret.

## 4. Flere steder i samme database (multi-tenancy)
**Valg:** Fælles tabeller, hvor data har `venue_id`.
**Alternativer:** Eget skema pr. sted. Egen database pr. sted.
**Hvorfor:** Det passer til datamodellen og er langt enklere at migrere og drifte. Tekniske krav N4 (et sted ser kun sine egne data) sikres i koden.
**Konsekvens:** Hver forespørgsel om stedets data skal filtrere på stedet fra sessionen. Glemmer vi det, kan data lække. Derfor findes kun én vej til stedet: `requireStaffUser()` (beslutning 7).

## 5. Tynde lag
**Valg:** Side eller Server Action kalder funktioner i `src/lib/`, som taler med databasen.
**Alternativer:** Al logik direkte i siderne. Fuld Clean/Hexagonal Architecture.
**Hvorfor:** Siderne forbliver små, og databasekald ligger ét sted. Fuld Clean Architecture ville give mange lag og abstraktioner, vi ikke har brug for.
**Konsekvens:** Vi skal selv holde disciplinen: ingen databasekald direkte i komponenter.

## 6. Server Actions til personale, route handlers til gæster og realtid
**Valg:** Personalets formularer bruger Server Actions. Holdenes svar og SSE bruger route handlers.
**Alternativer:** Route handlers (POST) til alt.
**Hvorfor:** Server Actions giver mindre kode til formularer. Gæsternes kald og SSE skal være almindelige HTTP-endepunkter.
**Konsekvens:** To måder at kalde serveren på. Begge valideres på serveren.

## 7. Login: argon2 og databasesessioner
**Valg:** Adgangskoder hashes med argon2. Sessionen er et tilfældigt token i en httpOnly-cookie. Databasen gemmer kun en SHA-256-hash af tokenet i tabellen `session`.
**Alternativer:** bcrypt eller bcryptjs. Stateless signeret token (JWT med `jose`).
**Hvorfor:** argon2 er den nyere standard, som OWASP anbefaler. En databasesession kan trækkes tilbage ved at slette rækken, så log ud virker rigtigt. Den kræver ingen ekstra pakke ud over `node:crypto`.
**Konsekvens:** Hver forespørgsel med login slår sessionen op i databasen (én forespørgsel pr. request). Vi tilføjede pakken `argon2`, som har en native del.

## 8. Egen validering af input
**Valg:** Små funktioner, der tjekker felterne i hver Server Action.
**Alternativer:** Valideringsbibliotek som zod.
**Hvorfor:** Få felter, ingen ekstra pakke og nem at forklare.
**Konsekvens:** Vokser antallet af formularer, bør vi overveje zod.

## 9. Sikkerhedsreglen samlet ét sted
**Valg:** `requireStaffUser()` i `src/lib/auth/session.ts` returnerer den indloggede bruger og stedet. Alle personalesider og -handlinger starter med den.
**Alternativer:** Tjek i hver side. Sted-id sendt fra klienten.
**Hvorfor:** Klienten må aldrig bestemme, hvilket sted der gælder (N4, N5). Ét sted er nemmere at gennemgå end mange.
**Konsekvens:** Nye personalesider skal huske at kalde den.
