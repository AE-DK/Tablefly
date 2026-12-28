# Arkitekturbeslutninger – Tablefly Quiz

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

## 10. Mailbekræftelse og samme svar uanset e-mail
**Valg:** Et nyt sted skal aktivere kontoen med et link i en mail, før det kan logge ind. Oprettelsen svarer ens, uanset om e-mailen allerede har en konto: "Vi har sendt en mail til dig". Findes e-mailen, får ejeren i stedet et nyt aktiveringslink (hvis kontoen ikke er aktiveret) eller en mail om, at kontoen allerede findes.
**Alternativer:** Ingen bekræftelse. Fejlen "e-mailen er i brug" ved oprettelse.
**Hvorfor:** Kun ejeren af e-mailen kan bruge kontoen, og ingen kan se på siden, hvem der har en konto. Aktiveringslinket er et engangstoken, hvor databasen kun gemmer en hash, og det udløber efter 24 timer.
**Konsekvens:** Brugeren skal åbne sin mail, før kontoen virker. Aktiveringen sker med et klik på en knap (POST) og ikke ved at åbne linket, fordi mailprogrammer nogle gange åbner links af sig selv. Login afslører først, at kontoen ikke er aktiveret, når adgangskoden er rigtig.

## 11. Mail: SMTP med nodemailer, Mailpit lokalt og Brevo i produktion
**Valg:** Pakken `nodemailer` sender mail over SMTP. Lokalt fanger Mailpit (i `compose.yaml`) alle mails, så ingen sendes ud. Brevo bruges i produktion. Opsætningen ligger i miljøvariablerne `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` og `APP_URL`.
**Alternativer:** Udbyderens egen API-klient. Sende fra egen server.
**Hvorfor:** SMTP er en standard, så vi kan skifte udbyder uden at ændre koden. Hemmeligheder ligger kun i miljøvariabler og aldrig i repoet. `.env.example` viser, hvilke der skal sættes.
**Konsekvens:** Brevo kræver en verificeret afsenderadresse. Fejler en mail, logger vi det og svarer stadig det samme, så svaret ikke afslører noget.

## 12. Begrænsning af forsøg i hukommelsen
**Valg:** Login tillader 5 forsøg pr. e-mail pr. 15 minutter. Mails til en eksisterende e-mail er begrænset til 3 pr. time, så vi ikke kan bruges til at fylde en andens indbakke. Tællerne ligger i serverens hukommelse (`src/lib/auth/rate-limit.ts`).
**Alternativer:** Tæller i databasen. Redis. Begrænsning pr. IP-adresse.
**Hvorfor:** Det er enkelt, og det passer til beslutning 1 (én instans).
**Konsekvens:** Tællerne nulstilles, når serveren genstarter, og de virker ikke på tværs af flere instanser. En angriber kan stadig låse en brugers login i 15 minutter ved at gætte på brugerens e-mail. Det er en bevidst afvejning.

## 13. Designsystem: designvariabler og egne komponenter
**Valg:** Farver, former og skygge ligger som variabler (`--ds-*`) i `src/app/globals.css`, og Tailwind-klasser som `bg-card`, `text-ink` og `bg-accent` peger på dem. Siderne bruger kun disse navne og aldrig rå farver. Knap, felt, kort, besked og sideramme er egne små komponenter i `src/components`. Standarddesignet er "Ren og neutral".
**Alternativer:** Tailwind-farver direkte i hver side. Et færdigt komponentbibliotek som shadcn/ui.
**Hvorfor:** Et design er ét sæt variabler, så et andet design kan skiftes ind uden at ændre siderne (TAB-69). Egne komponenter giver ingen nye pakker og kode, vi selv kan forklare.
**Konsekvens:** Nye sider skal bruge komponenterne og de samme navne. Kun lyst design findes nu, og mørk tilstand er slået fra, fordi den ville komme i konflikt med stedets valgte design.

## 14. Borde og QR-koder: tilfældigt token og pakken `qrcode`
**Valg:** Hvert bord (`table`) har et tilfældigt `qr_token` på 128 bit, som er unikt i hele databasen. QR-koden indeholder kun `APP_URL/play/<token>`. Koden tegnes som SVG på serveren med pakken `qrcode` (`src/lib/qr.ts`). Bordnavnet er unikt pr. sted. Printsiden har to størrelser: stor (én QR-kode pr. A4-side, til at lægge midt på bordet) og lille (mange små kort pr. side med stiplet skærelinje, til en bordholder). Valget sker i browseren, og siden bruger print-CSS.
**Alternativer:** Bordets id eller et løbenummer i QR-koden. At skrive QR-algoritmen selv. En QR-kode som billede fra en ekstern tjeneste.
**Hvorfor:** Et token kan ikke gættes, så ingen kan deltage ved et bord ved at prøve sig frem, og QR-koden afslører ikke stedets eller bordets id. QR-standarden er for stor til at skrive selv, og en ekstern tjeneste ville sende vores adresser ud af huset.
**Konsekvens:** Et token kan ikke ændres uden at printe en ny QR-kode. QR-koden peger på `APP_URL`, så den skal være rigtig i produktion, og lokalt skal den være computerens adresse på wifi for at virke fra en telefon. Siden `/play/[token]` laves i TAB-12.

## 15. Stedets design: tabel i koden og én kolonne i databasen
**Valg:** De 10 designs ligger som faste sæt designvariabler i `src/lib/designs.ts`. Stedet gemmer kun designets id i kolonnen `venue.design` (`null` = har ikke valgt endnu). Et design lægges på siden ved at overskrive `--ds-*`-variablerne i et `<style>`-element (`DesignStyle`). Forhåndsvisningen bruger de rigtige komponenter, hvor variablerne sættes på ét element. Serveren tjekker, at id'et findes i listen, før det gemmes.
**Alternativer:** Designs som rækker i databasen. Stedet vælger selv farver. En CSS-klasse pr. design i `globals.css`.
**Hvorfor:** Designs er kode, ikke data, og de ændrer sig kun, når vi udgiver en ny version. Så behøver vi hverken migration eller redigeringsside for dem, og stedet kan ikke gemme noget ugyldigt. Ét sted at læse alle designs gør dem nemme at forklare. Siderne er uændrede, fordi de allerede bruger variabelnavne (beslutning 13).
**Konsekvens:** Designene adskiller sig kun i farver, hjørneradius og skygge. Skrifttyper, glød, tykke kanter og farveforløb fra de første skitser er udeladt, så designet forbliver simpelt. "Ren og neutral" står to steder: i `designs.ts` og som standard i `globals.css`, og de skal være ens. Designet er valgt pr. sted, så alle borde og gæsteskærme hos stedet får det samme. Storskærmen får det, når den bygges (TAB-48).

## 16. Hosting: én Azure-VM med Dokploy, database på samme VM og ingen skalering
**Valg:** Løsningen hostes på én Linux-VM i Azure (Azure for Students, EU-region) med Dokploy. Applikationen og PostgreSQL kører som hver sin container på samme VM, og databasen ligger på et Docker-volume. Der kører én instans. Realtid er stadig SSE med kanaler i serverens hukommelse (beslutning 1). CI er en GitHub Actions-workflow (`.github/workflows/ci.yml`), der kører `npm run lint` og `npm run build` på pull requests og på `main`. CD er Dokploy, som bygger og deployer, når `main` opdateres. Hemmeligheder og `APP_URL` ligger som miljøvariabler i Dokploy og aldrig i koden. VM'en er en Standard B2ls_v2 (2 vCPU og 4 GiB), som Azure viste til ca. 38,54 US$ pr. måned, da vi valgte den. Databasen får en daglig backup med `pg_dump` (`scripts/ops/backup-db.sh`, cron kl. 03:15 UTC) til `/var/backups/tablefly` på VM'en, og dumps ældre end 14 dage slettes. Gendannelsen er afprøvet med `scripts/ops/restore-test.sh`, som gendanner den nyeste backup i en midlertidig database og sammenligner antal rækker i alle tabeller med den rigtige database (28. december 2026: alle 13 tabeller ens). Fremgangsmåden ved en rigtig gendannelse står i `docs/DRIFT.md`.
**Alternativer:** Administreret database (Azure Database for PostgreSQL) i stedet for en container. Azure App Service eller Container Apps i stedet for en VM. Flere instanser bag en load balancer, med Postgres `LISTEN/NOTIFY` eller Redis til realtid. En administreret realtidstjeneste (fx Azure Web PubSub eller Pusher).
**Hvorfor:** Fokusgruppen ønsker en billig løsning, og kravene (N1 til N6) stiller ingen krav om skalering. En VM med alt samlet er det billigste og enkleste at drive og forklare, og N6 (svar inden for ét sekund) kan opfyldes på én instans. K17 (kæder, ligaer, betaling), som ville give stor belastning, er bevidst ikke med. SSE er ikke selve begrænsningen: det er kanalerne i hukommelsen. WebSockets ville have samme problem. [TO FILL IN: kilde til fokusgruppens ønske, fx interview eller survey, og forventet belastning.]
**Konsekvens:** Backuppen ligger på samme VM som databasen, så den beskytter mod en fejl i databasen eller en sletning, men ikke mod, at VM'en eller disken går tabt. Derfor uploades hver backup også til Azure Blob Storage (konto `tableflyquizstorage`, container `db-backups`, LRS, Cool-tier), hvor en lifecycle-regel sletter filer efter 30 dage. Uploaden bruger en SAS-URL, som kun må tilføje og skrive blobs (ikke læse, liste eller slette), kun over HTTPS, og som udløber 31. januar 2027. URL'en ligger i `/etc/tablefly-backup.env` på VM'en (kun root) og aldrig i repoet. Den kan ikke IP-låses, fordi VM'en og kontoen ligger i samme region og kommunikerer over Azures interne netværk. Vi har selv ansvaret for backup, opdateringer af VM'en og HTTPS (Dokploy henter certifikat, og vi skal bruge et domæne). Genstart og deploy afbryder SSE-forbindelserne, og browseren genopretter dem selv (TAB-17). Kanaler skal ryddes op, når en quizaften slutter. Al realtid skal ligge bag `src/lib/realtime` med en lille grænseflade (`publish` og `subscribe` pr. quizaften), så vi kan skifte til Redis eller `LISTEN/NOTIFY` uden at ændre klienter og endepunkter. Skal løsningen skalere ud, skal realtid og begrænsningen af forsøg (beslutning 12) flyttes ud af hukommelsen, og databasen bør flyttes til en administreret tjeneste. [TO FILL IN: måling af samtidige forbindelser og svartid på VM'en.]

## 17. Dockerfile til Dokploy og migrationer ved opstart
**Valg:** Dokploy bygger appen med vores egen `Dockerfile` (byggetype Dockerfile) i stedet for Nixpacks. Billedet bygges i to trin på `node:24-bookworm-slim`, og containeren kører som brugeren `node`. Ved opstart kører `npm run db:migrate` og derefter `npm start`. `package.json` kræver Node 22 eller nyere (`engines`), og CI og Dockerfile bruger Node 24. Miljøvariabler (også hemmeligheder) sættes kun som kørselsvariabler i Dokploy. Buildet bruger en pladsholder til `DATABASE_URL`.
**Alternativer:** Nixpacks (Dokploys standard). Railpack. Next.js `output: "standalone"` for et mindre billede. En separat migrationsjob før hver deploy.
**Hvorfor:** Nixpacks valgte Node 18, som Next 16 og argon2 ikke virker med, og det er et ældre værktøj. Med en Dockerfile kontrollerer vi selv Node-versionen, og den samme fil kan køre lokalt, i CI og i Dokploy. Debian i stedet for Alpine, fordi argon2's færdige binærer er lavet til glibc, så ingen compiler er nødvendig. Hemmeligheder ligger ikke i billedets lag, som de gjorde med Nixpacks (Docker advarede om `SMTP_PASSWORD`). Migrationer ved opstart er enkelt og automatisk, og de kan ikke køre to gange samtidig, fordi vi kun kører én instans (beslutning 1).
**Konsekvens:** Billedet er stort (omkring 1,1 GB), fordi hele appen med dev-afhængigheder kopieres. `drizzle-kit` er en dev-afhængighed og skal være med, for at migrationerne kan køre. Går en migration galt, starter appen ikke, og det vises i containerens log. Med flere instanser skal migrationer flyttes til et separat trin. Vi har afprøvet billedet lokalt mod en tom database: migrationerne kørte, og siderne svarede.

## 18. Spørgsmål og svar: fire rækker, ét rigtigt svar og én fælles validering
**Valg:** Et spørgsmåls fire svarmuligheder er fire rækker i `answer_option` med `position` 0-3 og `is_correct`. Databasen sikrer med et unikt indeks på `question_id`, hvor `is_correct` er sand, at et spørgsmål aldrig har to rigtige svar. Reglerne for et gyldigt spørgsmål (længder, præcis fire svar og præcis ét rigtigt) står kun i `validateQuestion` i `src/lib/quiz/validate-question.ts`. Den tager et almindeligt objekt, så spørgsmål fra AI også skal igennem den (TAB-11). Når et spørgsmål rettes, opdateres svarene på deres plads og beholder deres id.
**Alternativer:** Fire kolonner eller JSON på spørgsmålet. En kolonne `correct_option_id` på spørgsmålet. Validering kun i formularen, med en særskilt validering til AI.
**Hvorfor:** Holdenes svar skal pege på én bestemt svarmulighed med en fremmednøgle, og det kræver rækker. Med `correct_option_id` ville de to tabeller pege på hinanden, så et spørgsmål er besværligt at indsætte. Indekset beskytter data, også hvis koden har en fejl. Én validering betyder, at AI-spørgsmål og egne spørgsmål følger samme regler.
**Konsekvens:** Databasen kan ikke sikre, at der er mindst ét rigtigt svar og præcis fire svarmuligheder, så al kode, der gemmer spørgsmål, skal kalde `validateQuestion` først. Når det rigtige svar skifter, skal alle fire først sættes til forkert, ellers afviser indekset ændringen. Den unikke nøgle (`id`, `question_id`) findes kun, for at `answer` kan få sin sammensatte fremmednøgle (TAB-13).

## 19. Quizaftenen: en tilstandsmaskine i én række
**Valg:** En quizaften er én række i `quiz_night` med en status (`lobby`, `open`, `closed` eller `finished`) og det aktuelle spørgsmål. Der er én funktion pr. overgang i `src/lib/db/quiz-nights.ts`, og hver overgang er én betinget `UPDATE`, hvor `WHERE` kræver stedet, den forventede status og, når man lukker for svar eller går videre, også det spørgsmål, quizmasteren så. Et delvist unikt indeks på `venue_id`, hvor status ikke er `finished`, sikrer højst én aktiv quizaften pr. sted. Spørgsmålene i en quiz kan ikke ændres, mens den spilles, men titlen kan. `quiz_night` har sin egen `venue_id`, selv om stedet også kan findes gennem quizzen.
**Alternativer:** Tilstanden i serverens hukommelse. At læse status, tjekke den i koden og derefter gemme. En kopi af spørgsmålene til hver quizaften, så quizzen kan rettes imens. Flere quizaftener ad gangen på samme sted.
**Hvorfor:** Tilstanden overlever genstart og deploy og er ens i alle faner. Med en betinget `UPDATE` håndterer databasen to samtidige klik ét ad gangen, så et spørgsmål aldrig springes over. Med én aktiv quizaften fører en QR-kode altid til præcis én. Indekset kræver `venue_id` i tabellen. At låse quizzen er langt enklere end en kopi.
**Konsekvens:** Vil et sted starte en ny quizaften, skal den gamle først afsluttes. En rettelse af spørgsmål og oprettelsen af en quizaften låser den samme række i `quiz` (`for update`), så de ikke kan ske samtidig. Ny kode, der ændrer spørgsmål, skal starte med `prepareQuestionChange` i `quizzes.ts`. Når quizaftenen er slut, kan quizzen rettes igen, og det skal der tages stilling til, når holdenes svar gemmes (TAB-13). Databasen kan ikke se et dobbeltklik, der rammer den næste knap, så knapperne er slået fra det første halve sekund.

## 20. Realtid sender kun et signal, og endepunktet kræver ikke login
**Valg:** Realtid sender aldrig data. Når en quizaften ændrer sig, kalder serveren `publish(quizNightId)` i `src/lib/realtime/channels.ts`, og SSE-endepunktet `/api/events/[quizNightId]` sender kun `data: changed` til alle, der lytter. Skærmen henter så sin egen side igen med `router.refresh()` (komponenten `<LiveRefresh>`), og siden bestemmer på serveren, hvad den må vise. Endepunktet kræver ikke login. Det svarer 404 for et id, der ikke findes, sender `: ping` hvert 25. sekund og fjerner kanalen, når den sidste lytter er væk. Klienten henter siden igen, hver gang forbindelsen åbnes, så en skærm, der har været væk, indhenter det, den har misset.
**Alternativer:** At sende tilstanden (spørgsmål, svar og stilling) gennem SSE. Login eller holdets cookie på endepunktet. WebSockets. Polling.
**Hvorfor:** Reglerne for, hvem der må se hvad, står kun ét sted: på siderne. Det rigtige svar kan ikke slippe ud gennem realtid, fordi beskeden ikke indeholder noget. Derfor er det sikkert, at endepunktet ikke kræver login, og det er nødvendigt, fordi holdenes telefoner ikke er logget ind. Man kan kun se, at en quizaften skifter, hvis man kender dens id, og id'et er et tilfældigt uuid. SSE er almindelig HTTP, går kun den vej, vi har brug for, og genopretter selv forbindelsen. Polling giver mange kald for ingenting og en forsinkelse.
**Konsekvens:** Hver skærm henter hele sin side ved hvert signal. Det er småt med de belastninger, vi forventer. Ny kode, der ændrer noget, en skærm viser (fx et hold, der kommer ind, eller et svar), skal kalde `publish(quizNightId)`, og en side, der skal følge med, skal have `<LiveRefresh>`. Kanalerne ligger i hukommelsen, så vi kører én instans (beslutning 1 og 16). Svaret har `Cache-Control: no-cache, no-transform`, så komprimeringen i `next start` ikke holder beskederne tilbage. Endepunktet har ingen `export const runtime`, fordi `cacheComponents` ikke tillader det, og Node er standard. `EventSource` giver op efter et svar, der ikke er 200 (fx 502 under deploy), så klienten åbner selv en ny forbindelse efter 5 sekunder.

## 21. Hold: en cookie med en tilfældig nøgle og ét hold pr. bord
**Valg:** Et hold er en række i `team` for ét bord i én quizaften. Når holdet trykker "Kom med i quizzen" på `/play/[token]`, laver serveren holdet og lægger en tilfældig nøgle i en `httpOnly`-cookie (`team`, 24 timer, kun under `/play`). Databasen gemmer kun en hash af nøglen, som ved personalets sessioner. Holdet findes altid ud fra cookien, og quizaftenen ud fra bordets sted. Intet id kommer fra klienten. Databasen sikrer ét hold pr. bord pr. quizaften med en unik nøgle på (`quiz_night_id`, `table_id`). Holdet får bordets navn som navn, indtil det vælger sit eget (TAB-16).
**Alternativer:** At holdet kommer med bare ved at åbne siden (en GET, der opretter et hold). Et hold-id eller bord-id i URL'en eller i en skjult formular. Login eller profil for gæster. At flere telefoner ved samme bord får hvert sit hold.
**Hvorfor:** En GET, der ændrer data, ville oprette hold, når en telefon eller en robot forhåndshenter linket, så der er et tryk på en knap. En tilfældig nøgle i en cookie kræver ingen profil og ingen personoplysninger (N3), og hashen betyder, at en lækket database ikke kan bruges til at udgive sig for et hold. Den unikke nøgle afgør to telefoner, der trykker samtidig, uden at koden skal vogte det.
**Konsekvens:** En telefon uden holdets cookie kommer ind igen med QR-koden (beslutning 22). Cookien gælder 24 timer, så en quizaften skal være overstået inden da. `team` har ikke `ON DELETE`, så en quizaften med hold kan ikke slettes uden at slette holdene først.

## 22. En telefon, der har mistet sin cookie, kommer ind igen med bordets QR-kode
**Valg:** Et holds telefoner er rækker i `team_session` (en hash af cookie-nøglen pr. telefon), og `team` har ikke selv en nøgle. Scanner en telefon uden holdets cookie et bord, der allerede har et hold i den aktive quizaften, viser siden holdets navn og knappen "Det er vores hold. Kom ind igen". Trykket giver telefonen en ny nøgle til det eksisterende hold (`rejoinTeam`). De andre telefoner virker stadig. Svar hører til holdet (`answer.team_id`), så holdets svar og point er der stadig.
**Alternativer:** At en ny nøgle afløser den gamle, så kun én telefon ad gangen virker. En kode, holdet skal skrive. At holdet får en ny række, og de gamle svar flyttes. At lade siden hente sig selv igen uden cookie (virker kun, når cookien er der).
**Hvorfor:** Bordets QR-kode er allerede den eneste hemmelighed, som deltagelsen bygger på, og den står på bordet. En ekstra kode ville kræve en profil eller noget at huske, og det er det, vi har fravalgt (N3 og kravet om ingen login). Flere nøgler pr. hold betyder, at en anden på holdet kan åbne siden på sin telefon uden at smide den første ud.
**Konsekvens:** Enhver, der kan scanne koden ved bordet, kan overtage holdet. Det er samme tillid som ved at komme med, og et hold kan ikke fjernes af en anden quizaften eller et andet sted. Migrationen (`0010`) fjerner `team.token_hash`, så hold, der allerede findes, mister deres cookie og skal bruge "Kom ind igen" én gang. Det er kun testhold i dag. En telefon, der kun mister nettet, behøver ikke dette: `useQuizNightEvents` henter siden igen, hver gang forbindelsen åbner. Rækkerne i `team_session` ryddes ikke op, men de slettes sammen med holdet.

## 23. Stillingen beregnes ud fra svarene, og det åbne spørgsmål tæller ikke med
**Valg:** Stillingen gemmes ikke. `getStandings` i `src/lib/db/standings.ts` regner den ud med én forespørgsel, hver gang en side vises. Point er antallet af svar, hvis svarmulighed har `is_correct = true` (left join fra `team` til `answer` og til den rigtige `answer_option`, så hold uden svar får 0). Placeringen er SQL's `rank()`, så hold med lige mange point deler pladsen (1, 1, 3). Mens et spørgsmål er `open`, tæller svarene til det ikke med. De tæller fra det øjeblik, quizmasteren klikker "Vis svar" (`closed`). Svarstatus (`getAnswerStatus`) viser kun, hvem der har svaret, og antallet af rigtige svar kun i `closed`. Funktionerne tager kun `quizNightId`, så siden skal tjekke stedet først (`requireQuizNight` eller `getQuizNightForScreen`).
**Alternativer:** En kolonne med point på `team`, der opdateres ved hvert svar. En tabel med stillingen. At tælle det åbne spørgsmål med og lade siderne skjule stillingen, mens der svares. `dense_rank()` (1, 1, 2) eller `row_number()` (1, 2, 3).
**Hvorfor:** En gemt stilling kan komme ud af trit med svarene, fx hvis et svar gemmes, men point ikke opdateres. En beregnet stilling er altid rigtig, og forespørgslen er lille ved et steds antal hold og spørgsmål. Talte det åbne spørgsmål med, ville et hold, der lige har svaret rigtigt, stige i stillingen, og så kunne man se det rigtige svar, før quizmasteren viser det. Når reglen står i forespørgslen, kan ingen side vise den forkerte stilling, og `getStandings` er sikker at vise overalt, også på holdenes telefoner. `rank()` er den placering, man kender fra sport.
**Konsekvens:** Hver visning af stillingen koster én forespørgsel, og hvert svar giver én `router.refresh()` hos quizmasteren og på storskærmen. Retter eller sletter man et spørgsmål efter en quizaften, slettes svarene til det (`ON DELETE CASCADE`), og den gamle stilling ændrer sig, fordi der ikke er nogen kopi af den.

## 24. AI bag ét fælles interface, hvor udbyderen vælges med miljøvariabler
**Valg:** Alle AI-kald går gennem én funktion, `generateQuiz(messages)` i `src/lib/ai/generate-quiz.ts`. Den tager samtalen med quizmasteren og giver enten en quiz (`ok: true`, titel og spørgsmål i samme form som `validateQuestion` bruger) eller en fejl (`quota`, `timeout`, `provider` eller `format`) med målinger. Hver udbyder (Groq, Gemini og Cohere) har en lille adapter i `src/lib/ai/providers/`, der kun bygger kaldet og læser svaret, og kaldet laves med Nodes indbyggede `fetch`. Udbyder og model vælges med `AI_PROVIDER` og `AI_MODEL`, og nøglerne læses kun i `src/lib/ai/config.ts`. Hver udbyders egen JSON-skema-tilstand bruges, og skemaet har `correctIndex` (0–3) i stedet for `isCorrect` på hver svarmulighed. Formatet afgøres af `parseQuizResponse` i `src/lib/ai/parse-quiz.ts`, som sender hvert spørgsmål gennem `validateQuestion` (beslutning 18). `generateQuiz` prøver aldrig igen, heller ikke ved HTTP 429. Selve modelvalget kommer som en senere beslutning efter analysen af modeltesten i `docs/ai-test/`.
**Alternativer:** Én udbyder skrevet direkte ind i siden. Udbydernes SDK'er. Et fælles bibliotek til flere udbydere (fx Vercel AI SDK). En særskilt validering af AI-spørgsmål. `isCorrect` på hver svarmulighed i skemaet. Nye forsøg inde i funktionen.
**Hvorfor:** Udbyderen er ikke valgt endnu, og gratis vilkår kan ændre sig. Med ét interface kan vi teste tre modeller med præcis samme prompt og skema og bagefter skifte udbyder uden at ændre siderne. `fetch` kræver ingen nye pakker, viser præcis hvad der sendes, og måler svartiden ens for alle. `correctIndex` gør det umuligt for modellen at markere to rigtige svar. Én validering betyder, at AI-spørgsmål og egne spørgsmål følger samme regler. Uden nye forsøg i funktionen bestemmer kalderen selv, om der skal ventes, så quizmasteren ikke sidder og venter på en kvote.
**Konsekvens:** En ny udbyder er én lille fil og en linje i `config.ts`. Skemaet skal holdes simpelt, fordi udbyderne understøtter forskellige dele af JSON Schema (Cohere har fx ikke `minItems` og `maxItems`), så antal og længder tjekkes i koden. Indstillinger, som kun én udbyder har (fx Coheres tænkning, der ikke kan slås fra for Command A+), står i adapteren. Nøglerne må aldrig have `NEXT_PUBLIC_`. Gemini bruges kun i modeltesten, fordi Googles gratis vilkår ikke tillader en app for brugere i EØS, og `AI_PROVIDER` må aldrig være `gemini` i produktion.
