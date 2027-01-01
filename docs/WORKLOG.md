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

## 2027-01-01 16:10 · Enes · TAB-19 – Quizmaster beder AI rette i udkastet (med TAB-56 og TAB-57)
**Status:** Færdig
**Branch:** TAB-19-ai-follow-up
**Ændret:** Siden "Ret spørgsmål" har fået afsnittet "Få hjælp fra AI" mellem formularen og "Slet spørgsmål": et valgfrit felt "Dit ønske til AI (valgfrit)" (højst 200 tegn) og knapperne "Gør sværere" (TAB-56) og "Erstat spørgsmålet" (TAB-57). Det virker for alle spørgsmål, både egne og fra AI, og resultatet er altid et udkast fra AI på samme plads, som skal godkendes, før quizzen kan startes. Ny `buildFollowUpMessages` i `src/lib/ai/follow-up-request.ts` sender en samtale til `generateQuizWithFallback`: spørgsmålet, som det står nu, som AI's tidligere svar i JSON, og instruksen med ønsket til sidst. Ved "Erstat" står quizzens andre spørgsmål i instruksen. `SYSTEM_PROMPT`, adapterne og formattjekket er uændrede, og kun det første spørgsmål bruges. Ny `replaceQuestionWithAi` i `src/lib/db/quizzes.ts` låser quizzen (`prepareQuestionChange`), blander svarmulighederne, retter tekst og svarmuligheder på de rækker, der findes (samme id'er), og gør spørgsmålet til `ai`/`draft`. Den delte kode med `updateQuestion` er flyttet ud i `writeQuestion`, og `updateQuestion` virker som før. Ny handling `requestAiFollowUp` i `quizzes/actions.ts` tjekker låsen før AI-kaldet og bruger samme grænse som AI-siden (10 pr. sted pr. time). Beslutning 34 i `docs/ARKITEKTUR.md`, og beslutning 31 henviser nu til den. Ingen skemaændring, ingen migration og ingen nye pakker.
**Acceptkriterier:**
- [x] Quizmasteren kan give AI en opfølgende instruktion om udkastet (de to knapper og et frit ønske. Afprøvet i browseren og med script: ønsket følges, fx "om dansk fodbold i stedet" gav et spørgsmål om EM 1992)
- [x] AI kan gøre et bestemt spørgsmål sværere, TAB-56 (afprøvet: Grundloven "hvilket år" blev til "hvilken dato" med fire datoer tæt på hinanden. Spørgsmålet blev et udkast på samme plads med samme id'er, og quizzen kunne ikke startes, før det var godkendt)
- [x] AI kan erstatte et bestemt spørgsmål, TAB-57 (afprøvet med og uden ønske. Gemini svarede HTTP 503 begge gange, så Groq tog over, som beslutning 32 beskriver)
**Til makker:**
- Ingen af dine filer er ændret. Handlingen bruger din `tooManyAttempts` med samme nøgle som AI-siden (`ai:${venueId}`), så AI-siden og rettelserne deler grænsen på 10 pr. time.
- Teksten ved grænsen på AI-siden hedder nu "Du har bedt AI om meget på kort tid. Prøv igen om lidt.", fordi den gælder begge steder.
**Opfølgning:**
- Den gamle udgave af et spørgsmål gemmes ikke, når AI skriver det om. Quizmasteren kan bede igen eller rette selv. En "Fortryd" ville kræve, at den gamle udgave gemmes.
- "Sværere" og "ikke det samme som de andre spørgsmål" er modellens vurdering. I afprøvningen skrev Groq et spørgsmål om samme emne som et af quizzens andre. Godkendelsen fanger det, men det kunne tjekkes bedre, fx ved at sende quizzens spørgsmål med på AI-siden også.

## 2027-01-01 15:55 · Enes · TAB-87 – Omdøb og fjern et hold
**Status:** Færdig
**Branch:** TAB-87-manage-teams
**Ændret:** Quizmasteren kan omdøbe og fjerne et hold på quizaftenens side: i lobbyen med knapperne "Omdøb" og "Fjern" ved hvert hold, og i open og closed i et foldbart afsnit "Ret eller fjern et hold" under svarstatus eller stillingen. Når quizaftenen er afsluttet, kan intet ændres. Ny fil `src/lib/db/team-admin.ts` med `renameTeam` og `removeTeam`, så `teams.ts` er uændret. Begge låser holdet og quizaftenen med `for update`, finder stedet via `quiz_night.venue_id` (N4) og kalder `publish`, så storskærmen, quizmasterens side og holdets telefon opdateres. Et nyt navn tjekkes med `parseTeamName` (samme regler som ved tilmelding), og det unikke indeks `team_name_per_quiz_night` afgør, om navnet er ledigt ("Navnet er allerede taget i denne quizaften."). "Fjern" har to trin ("Holdet og dets svar fjernes. Det kan ikke fortrydes.") og sletter holdets svar og så holdet. Stillingen regnes om af sig selv. Et fjernet holds telefon viser "Jeres hold er ikke længere med i quizaftenen. I kan deltage igen med et nyt navn." over tilmeldingen. Ingen skemaændring, ingen migration og ingen nye pakker.
**Acceptkriterier:**
- [x] Quizmasteren kan omdøbe et hold. Navnet er stadig unikt i quizaftenen og følger samme regler som ved tilmelding (afprøvet i browseren og med script: "quiz kongerne" og "QUIZ KONGERNE" afvises, når "Quiz Kongerne" findes, og to omdøbninger til samme navn på samme tid giver én gemt og én afvist)
- [x] Quizmasteren kan fjerne et hold, og holdets svar fjernes med (afprøvet: svar og sessioner er væk, og stillingen er regnet om)
- [x] Holdets telefon får en tydelig besked, hvis holdet er fjernet, og kan melde sig ind igen med et nyt navn (afprøvet i browseren og med script, også efter en slettet lobby)
- [x] Ændringen vises i realtid på storskærmen (afprøvet i browseren. Script: ét signal pr. ændring og intet ved et afvist navn)
**Til makker:**
- Jeg har rettet i to af dine filer:
  - `src/app/play/[token]/page.tsx`: har telefonen en holdcookie, men findes holdet ikke længere (og bordet har ikke et andet hold), vises beskeden ovenfor over tilmeldingen (`teamIsGone`). Resten af siden er uændret.
  - `src/lib/db/answers.ts`: `submitAnswer` fanger fejl 23503 (fremmednøgle) og svarer `"not-open"`. Fjerner quizmasteren et hold i det øjeblik, holdet svarer, venter svaret på låsen og finder så holdet væk. Før fik telefonen Next' fejlside, nu viser den beskeden. Målt: 40 af 40 gange `"not-open"`, og et almindeligt svar giver stadig `"saved"` og `"already-answered"`. Grunden står som kommentar.
- `team-admin.ts` sletter rækker i dine tabeller `answer` og `team` (ét hold ad gangen, aldrig i en afsluttet quizaften). `team_session` følger med via cascade.
**Opfølgning:**
- Appen har ingen `error.tsx`, så en uventet fejl viser Next' standardside. En fejlside i appens design ville være pænere (TAB-68).

## 2027-01-01 15:40 · Enes · TAB-89 – Tidligere quizaftener
**Status:** Færdig
**Branch:** TAB-89-quiz-night-history
**Ændret:** Ny side `/quiz-nights` med stedets quizaftener, nyeste først: quizzens titel, dato og klokkeslæt i dansk tid ("31. dec. 2026 kl. 20.15", fra `quiz_night.created_at`), status (Venter på hold, I gang eller Afsluttet), antal hold og for afsluttede aftener vinderen. Ved uafgjort vises alle hold på plads 1 ("Vinder: Bord 4 og Quiz Kongerne"), ellers "Ingen hold" eller "Ingen point". Siden nås med "Tidligere quizaftener" på `/quizzes` og "Quizaftener" i sidemenuen. En afsluttet quizaften viser nu også "Holdenes svar" under stillingen: ét foldbart afsnit pr. spørgsmål med "X af Y rigtige", det rigtige svar og ✓, ✗ eller "intet svar" for hvert hold. I lobbyen er der en knap "Slet quizaftenen" med to trin til en quizaften, der er åbnet ved en fejl. Nye funktioner: `listQuizNights` og `deleteQuizNight` i `quiz-nights.ts`, `getWinners` (én forespørgsel for hele listen med `rank()` pr. quizaften) og `listAnswers` i `standings.ts`. `deleteQuizNight` låser rækken, virker kun i `lobby`, sletter holdene og quizaftenen i én transaktion og kalder `publish`, så telefoner og storskærm opdateres. Ingen skemaændring, ingen migration og ingen nye pakker.
**Acceptkriterier:**
- [x] Der er en liste over stedets quizaftener med quiz, dato og status (afprøvet i browseren og med script)
- [x] Jeg kan åbne en afsluttet aften og se den endelige stilling og holdenes svar (afprøvet, også uafgjort og hold uden svar)
- [x] Jeg kan slette en quizaften, der ikke er startet (afprøvet med en telefon i lobbyen. `open`, `closed` og `finished` giver `"started"`, og sletning og start på samme tid 40 gange gav aldrig begge)
- [x] Et sted ser kun sine egne quizaftener (N4, afprøvet: et andet sted får `not-found` og ser ingen af aftenerne i listen)
**Til makker:**
- `deleteQuizNight` i `src/lib/db/quiz-nights.ts` sletter rækker i din tabel `team` (holdene i en quizaften i lobbyen, før nogen kan have svaret). Sessionerne i `team_session` følger med via cascade. Telefonerne viser bagefter "Der er ingen quiz i gang lige nu". Et bord, hvis eneste hold er slettet på den måde, kan slettes igen.
- Jeg har rettet i din `src/app/(staff)/sidebar.tsx`: nyt menupunkt "Quizaftener" (`/quiz-nights`) efter "Quizzer". Ikonet ligger i min mappe (`quiz-nights/quiz-night-icon.tsx`), så `src/components/icons.tsx` er uændret.
- Testen med et andet sted (`not-found`) dækker også "resultater" i N4: et andet steds quizmaster kan hverken se listen, holdnavnene, stillingen eller holdenes svar for en afsluttet quizaften. Det kan bruges i TAB-24 og TAB-6, som venter på det.
**Opfølgning:**
- Listen har ingen sider. Bliver den meget lang, bør den deles op.
- Datoen er, da quizaftenen blev oprettet, ikke da den startede.
- Holdenes svar viser quizzen, som den er nu, så en spillet quiz, der rettes bagefter, ændrer historikken (beslutning 33, Opfølgning fra TAB-88).

## 2027-01-01 15:25 · Enes · TAB-55 – Navn og logo vises på storskærmen
**Status:** Færdig
**Branch:** TAB-55-venue-on-screen
**Ændret:** Storskærmen viser stedets logo og navn øverst i alle fire tilstande (lobby, spørgsmål åbent, svaret vises, afsluttet) med Abduls `VenueHeader`. Stedets id og navn kommer fra quizaftenen: `getQuizNightForScreen` giver nu også `venue: { id, name }` fra den forespørgsel, der allerede tjekker, at quizaftenen hører til den indloggede brugers sted (N4). `logoVersion` er `findLogoVersion(venueId)`, så et sted uden logo kun får navnet. `VenueHeader` har fået en valgfri prop `large` (logo 80 px og 128 px på en stor skærm, navnet `text-3xl`/`text-5xl`, og et langt navn brydes), fordi storskærmen læses på tværs af lokalet. Uden `large` er komponenten uændret. Ingen skemaændring, ingen migration og ingen nye pakker.
**Acceptkriterier:**
- [x] Navn og logo vises på storskærmen (afprøvet i browseren og med script i lobby, open, closed og finished)
- [x] Uden logo vises kun navnet (afprøvet)
- [x] Stedets design bruges stadig (afprøvet med to designs og ved skift af design i browseren)
- [x] Virker i fuld bredde og på 390 px (afprøvet i browseren)
- [x] Et andet sted ser hverken navn eller logo (N4, afprøvet med script)
**Til makker:**
- TAB-18 kan nu testes på storskærmen. TAB-55 står med dig som ansvarlig i Jira.
- Jeg har rettet i din `src/components/venue-header.tsx`: den har fået en valgfri prop `large` til storskærmen. Uden den ser komponenten ud som før, så dine sider er uændrede.
**Opfølgning:** Intet.

## 2026-12-31 16:35 · Enes · TAB-88 – Slet en quiz
**Status:** Færdig
**Branch:** TAB-88-delete-quiz
**Ændret:** Nederst på quizzens side er der en knap "Slet quiz" med to trin. Første klik viser "Quizzen og alle dens spørgsmål slettes. Det kan ikke fortrydes." og "Ja, slet quizzen" / "Nej, fortryd". Bagefter kommer quizmasteren til `/quizzes` med beskeden "Quizzen er slettet." Ny `deleteQuiz(venueId, quizId)` i `src/lib/db/quizzes.ts` låser quiz-rækken som `createQuizNight` og giver `"not-found"`, `"locked"` (en quizaften er i gang), `"played"` (quizzen har en afsluttet quizaften) eller `"deleted"`. Spørgsmål og svarmuligheder følger med via cascade. En spillet quiz kan ikke slettes, og siden viser "Quizzen er blevet spillet og kan ikke slettes, fordi resultaterne gemmes." i stedet for knappen (beslutning 33 i `ARKITEKTUR.md`). Mens quizzen er i gang, er der ingen knap. Ny `ConfirmButton` i `quiz-nights/confirm-button.tsx` (to trin), som TAB-89 og TAB-87 også skal bruge. Ingen skemaændring, ingen migration og ingen nye pakker.
**Acceptkriterier:**
- [x] Jeg kan slette en quiz efter en bekræftelse, der siger, at det ikke kan fortrydes (afprøvet i browseren og med script)
- [x] Spørgsmål og svarmuligheder slettes med (afprøvet i databasen, også med AI-udkast)
- [x] En quiz, der er i gang i en åben quizaften, kan ikke slettes (`"locked"` i lobby, open og closed. Sletning og start på samme tid 20 gange: aldrig begge)
- [x] Beslutning om afsluttede quizaftener og deres resultater: en spillet quiz kan ikke slettes, så resultaterne bevares (beslutning 33. Afprøvet: `"played"`, og spørgsmålene står der stadig)
**Til makker:** Intet, du skal gøre. Et andet steds quiz giver `"not-found"` (N4).
**Opfølgning:**
- En spillet quiz kan stadig rettes, fordi låsen på spørgsmål kun gælder, mens quizaftenen er i gang. Et slettet spørgsmål sletter holdenes svar (cascade), og et rettet rigtigt svar ændrer den gamle stilling. Løsningen er enten at låse en spillet quiz helt (og kunne kopiere den) eller at gemme spørgsmålene, som de var, da de blev spillet (beslutning 33).
- En spillet quiz bliver i listen for altid. Bliver listen lang, kan vi senere vise spillede quizzer for sig.

## 2026-12-31 15:30 · Enes · TAB-9 – Quizmaster får et AI-udkast (del 2: AI-udkast på siden og godkendelse, med TAB-10 og TAB-11)
**Status:** Færdig
**Branch:** TAB-9-ai-draft
**Ændret:** Quizzens side har en ny knap "Få spørgsmål fra AI", der fører til `/quizzes/[quizId]/ai`. Her vælger quizmasteren emne (2–100 tegn), antal (1–20, standard 10) og sværhedsgrad (let, middel, svær eller blandet). Valgene tjekkes på serveren og bliver til én besked til AI. AI kaldes kun fra Server Action `requestAiQuestions` gennem den nye `generateQuizWithFallback` i `src/lib/ai/`. Den kalder Gemini 3.5 Flash-Lite og én gang Groq (gpt-oss-120b) som reserve, hvis Gemini svarer med `quota` eller `provider`. Reserven bruges ikke ved `format` og `timeout`, fordi Cloudflare afbryder efter cirka 100 s. Kun det ønskede antal spørgsmål gemmes. Svarmulighederne blandes på serveren (Fisher–Yates med `crypto.randomInt`, `src/lib/quiz/shuffle-options.ts`), og spørgsmålene gemmes i én transaktion som `ai`/`draft` efter quizzens egne (`addAiQuestions`). Quizzens side viser "Udkast fra AI" og "Fra AI", "Godkend" og "Godkend alle (X)", og i stedet for startknappen står der, hvor mange der mangler. `createQuizNight` giver `"not-approved"`, når quizzen har udkast. `validateQuestion` kræver nu fire forskellige svarmuligheder. Højst 10 AI-forespørgsler pr. sted pr. time. Beslutning 31 og 32 i `ARKITEKTUR.md` (24 er rettet, så den ikke længere siger, at Gemini aldrig må bruges). Scoringen af modeltesten og nøglen ligger nu i `docs/ai-test/` (`scoring-spoergsmaal-claude.csv`, `scoring-quiz-claude.csv` og `noegle.json`). Ingen skemaændringer, ingen migration og ingen nye pakker.
**Acceptkriterier:**
- [x] TAB-31: Quizmasteren kan vælge emne, antal spørgsmål og sværhedsgrad (afprøvet i browseren og med fejl ved felterne for emne "x" og antal 25)
- [x] TAB-32: AI laver et udkast ud fra de valg (afprøvet med 3 rigtige kald: Gemini 5 og 8 spørgsmål, Groq 3 som reserve, alle gyldige og med det ønskede antal)
- [x] N2: Nøglen findes kun på serveren og sendes aldrig til browseren (AI kaldes kun fra en Server Action. Efter build: nøglerne, deres navne, udbydernes adresser og `x-goog-api-key` blev ikke fundet i `.next/static`)
- [x] TAB-33: Spørgsmål fra AI gemmes som udkast (`source: ai`, `status: draft`, afprøvet i databasen)
- [x] TAB-34: Quizmasteren kan godkende spørgsmålene, ét eller alle (afprøvet i browseren og med script. En rettelse godkender ikke)
- [x] TAB-35: En quiz kan kun startes, når alle dens spørgsmål er godkendt (`createQuizNight` gav `"not-approved"` med 3 og 2 udkast og virkede efter "Godkend alle")
- [x] TAB-36: Et AI-svar uden fire svarmuligheder bliver afvist (`parseQuizResponse` via `validateQuestion`, nu brugt i appen. Intet gemmes, og quizmasteren får beskeden "AI's svar kunne ikke bruges, så intet er gemt. Prøv igen.")
- [x] TAB-37: Et AI-svar uden præcis ét rigtigt svar bliver afvist (samme vej som TAB-36)
**Til makker:**
- Jeg bruger din `tooManyAttempts` fra `src/lib/auth/rate-limit.ts` med nøglen `ai:${venueId}` (10 pr. time) uden at rette i den.
- Ny regel i `validateQuestion`: svarmulighederne skal være forskellige, uden forskel på store og små bogstaver og mellemrum ("Svarmulighederne skal være forskellige."). Den gælder alle spørgsmål. Et gammelt spørgsmål med to ens svar kan ikke gemmes igen, før det er rettet. Det påvirker ikke holdenes svar.
- Nye miljøvariabler i `.env.example`: `AI_FALLBACK_PROVIDER` og `AI_FALLBACK_MODEL`. I Dokploy skal der sættes `AI_PROVIDER=gemini`, `AI_MODEL=gemini-3.5-flash-lite`, `AI_FALLBACK_PROVIDER=groq`, `AI_FALLBACK_MODEL=openai/gpt-oss-120b`, `GEMINI_API_KEY` og `GROQ_API_KEY`. Nøglerne giver jeg dig selv.
- `CLAUDE.md`: AI-linjen er rettet til modelvalget og reserven.
- Ingen nye tabeller, så `deleteVenue` skal ikke udvides.
**Opfølgning:**
- Opfølgningen fra del 1 om titlens længde udgår: AI's titel bruges ikke, fordi spørgsmålene lægges i en quiz, der allerede har en titel.
- Googles vilkår tillader kun betalt Gemini i en app for brugere i EØS, så rigtig drift kræver en betalt Gemini-nøgle (beslutning 32).
- Grænsen på 10 pr. time tælles i hukommelsen og nulstilles ved genstart.
- Reserven er afprøvet med forkerte modelnavne og ikke med rigtige HTTP 429- og 503-fejl.
- Enes og Abdul stikprøvetjekker 2–3 quizzer hver af Claudes scoring.

## 2026-12-29 02:00 · Abdulcelil Sekerci · TAB-95 – Pænere mails, der passer til forsiden
**Status:** Færdig (kan sættes til Færdig, når mailene er set i en rigtig indbakke)
**Branch:** TAB-95-mail-design
**Ændret:** Alle seks mails (aktivering, "du har allerede en konto", nulstil adgangskode, bekræft ny e-mail, besked til den gamle e-mail og invitation) har fået samme udseende som forsidens standarddesign: logo øverst, gul baggrund, hvidt kort med sort kant og hård skygge, stor koralrød knap og lille tekst nederst. Under knappen står linket som tekst, hvis knappen ikke virker. Der er stadig en ren tekstudgave med samme indhold og link. Ny `sendBrandedMail` i `src/lib/mail/template.ts` bygger både HTML (tabeller og inline stil, fordi mailprogrammer ignorerer det meste CSS) og tekst ud fra de samme dele, så de ikke kan komme fra hinanden. Tekst udefra (stedets navn, e-mailadresser) bliver gjort uskadelig, før den kommer i HTML. Logoet er en lille PNG, der følger med mailen som indlejret billede (`logo-png.ts`), så den vises uden at hente noget fra en server og altid er med i buildet. `sendMail` kan nu også sende HTML og vedhæftninger. Teksten er let omskrevet til "Tryk på knappen", men har samme indhold og de samme frister som før. Ingen skemaændring og ingen nye pakker.
**Acceptkriterier:**
- [x] Alle seks mails har forsidens udseende (set som skærmbillede på 700 og 390 px, tre af mailene)
- [x] Knap og linket som tekst under (set)
- [x] Ren tekstudgave med samme indhold og link (kontrolleret i teksten)
- [x] Tekst udefra kan ikke blive til HTML (afprøvet med et stednavn med `<b>` og en adresse med `<img>`)
- [x] Kan læses på en telefon, og logoet ligger i selve mailen (set på 390 px)
**Til makker:** Intet.
**Opfølgning:** Mailene er ikke afprøvet i Mailpit eller i en rigtig indbakke (Gmail, Outlook, iPhone), fordi Docker ikke kørte. Gmail og Outlook ignorerer den hårde skygge, og mørk tilstand er slået fra i mailen (`color-scheme: light only`). Mailen følger altid standarddesignet og ikke stedets eget design. Mailens farver står som faste værdier i `template.ts` og skal følge med, hvis standarddesignet skifter.

## 2026-12-29 01:15 · Abdulcelil Sekerci · TAB-94 – "Legende og farverig" som standarddesign
**Status:** Færdig (kan sættes til Færdig, når den er set live)
**Branch:** TAB-94-default-design
**Ændret:** Standarddesignet er nu "Legende og farverig" (gul baggrund, koralrød accent, sorte kanter, hård skygge) i stedet for "Ren og neutral". `DEFAULT_DESIGN` i `src/lib/designs.ts` er `playful`, og standardværdierne i `:root` i `src/app/globals.css` er det samme sæt (jeg har tjekket, at de er ens). Det giver farverne på forsiden, log ind-siderne og et sted, der ikke har valgt design. Springer et nyt sted designvalget over, gemmes nu "Legende og farverig". Steder, der allerede har valgt et design (også "Ren og neutral"), beholder det. Fanebladsikonet (`icon.svg`, `apple-icon.png`) er koralrødt som logoet. Forsidens fire eksempler er nu Legende og farverig, Varm pub-stemning, Retro arkade og Ren og neutral (Nordisk pastel er skiftet ud, så standarden er med, og forsiden starter med sit eget design). `CLAUDE.md` og beslutning 15 i `ARKITEKTUR.md` siger nu, at standarden er "Legende og farverig". Ingen skemaændring og ingen nye pakker.
**Acceptkriterier:**
- [x] Standarddesignet er "Legende og farverig" (afprøvet: gul baggrund og accent #ff5a5f)
- [x] Forside, log ind-sider og et sted uden valgt design bruger det (afprøvet)
- [x] Springer man valget over, gemmes "Legende og farverig" (afprøvet i databasen)
- [x] Steder med et valgt design beholder det (afprøvet med "Ren og neutral")
- [x] Fanebladsikonet har samme farve (set i tegningen, ikke i et rigtigt faneblad)
**Til makker:** Enes, storskærmen og quizmasterens sider får den gule baggrund og de sorte kanter, hvis stedet ikke har valgt andet. Kig dem igennem, om de stadig kan læses, især koralrød tekst på gul baggrund.
**Opfølgning:** Koralrød tekst (fx "Log ind" og "Quiz" i logoet) på den gule baggrund har lavere kontrast end blå på lys grå. Det skal tjekkes, om det er læseligt nok, og accentfarven i designet kan evt. gøres mørkere. Det hører til designet (TAB-69).

## 2026-12-29 00:30 · Abdulcelil Sekerci · TAB-93 – Landingsside, logo og fanebladsikon
**Status:** Færdig (kan sættes til Færdig, når den er set på en rigtig telefon og computer)
**Branch:** TAB-93-landing-page
**Ændret:** Forsiden `/` er ikke længere Next.js' skabelon, men en landingsside (`src/app/page.tsx`) med overskrift og knapper (Opret konto, Log ind), "Sådan virker det" i tre trin, et afsnit "Dit sted, dit udtryk" med fire designs som telefonskærm (`design-showcase.tsx`: Ren og neutral, Varm pub-stemning, Retro arkade og Nordisk pastel). Designet skifter af sig selv, mens man ruller: på computer står telefonen fast, mens siden rulles forbi, og på telefon skifter det, mens afsnittet rulles forbi. Knapperne virker stadig, og et klik bliver stående, til rulningen går videre til næste design. Hvis man har bedt om mindre bevægelse, skifter det ikke ved rulning, fire korte punkter og en afsluttende opfordring. Der står intet om pris og ingen tal eller kundenavne. Nyt logo (`src/components/logo.tsx`): et spørgsmålstegn med vinger, tegnet som SVG og med designets farver, så det følger stedets design. Det bruges på forsiden, på log ind-siderne og øverst i sidemenuen. Logoet er et link til forsiden på forsiden og i `PageShell` (log ind osv.), men ikke på holdenes sider (`logoLink={false}` i `play/[token]/page.tsx`), og i sidemenuen fører det til oversigten. Fanebladet bruger `src/app/icon.svg`, og `apple-icon.png` er til hjemmeskærmen. `favicon.ico` og skabelonens billeder i `public/` er fjernet. Titel og beskrivelse er sat. Ingen nye pakker.
**Acceptkriterier:**
- [x] Forsiden forklarer Tablefly Quiz kort og minimalistisk, også at gæster hverken skal bruge app eller login (afprøvet)
- [x] Fire designs som telefonskærme, der skifter ved rulning og ved klik (afprøvet på 1440 og 390 px, også med mindre bevægelse slået til)
- [x] Knapper til Opret konto og Log ind, intet om pris (afprøvet)
- [x] Logo på forsiden, log ind-siderne og i sidemenuen (afprøvet)
- [x] Fanebladet viser logoet og ikke Next.js, titel og beskrivelse er sat (afprøvet i HTML, ikke i et rigtigt faneblad. Browsere gemmer ikon længe, så brug en hård genindlæsning)
- [x] Virker på telefon og computer (afprøvet på 390 og 1440 px, ingen sidelæns rulning)
**Til makker:** Logoet findes som `<Logo />` og `<LogoMark />` i `src/components`. Storskærmen kan bruge det, hvis den skal have det med.
**Opfølgning:** Ingen billeder af den rigtige storskærm eller quizmasterens side på forsiden. Teksten på forsiden er min egen og skal læses igennem af jer begge. Ikonet er ikke afprøvet på en iPhones hjemmeskærm. Siden er kun på dansk.

## 2026-12-28 23:50 · Abdulcelil Sekerci · TAB-92 – Indloggede sendes væk fra login og tilmelding
**Status:** Færdig (kan sættes til Færdig, når den er set live)
**Branch:** TAB-92-redirect-when-logged-in
**Ændret:** `/login`, `/signup`, `/forgot` og `/resend` sender en indlogget quizmaster til oversigten. Siderne er pakket ind i `LoggedOutOnly` (`src/app/(staff)/logged-out-only.tsx`), som viser intet, mens den tjekker, så formularen ikke når at blinke frem. Handlingerne `login` og `signup` kalder `redirectIfLoggedIn()` (ny i `src/lib/auth/session.ts`), så et direkte kald, mens man er logget ind, hverken laver en ny session eller en ny konto. Siderne til aktivering, nulstilling og invitation er ikke ændret, fordi de åbnes fra et mailLink og skal virke, uanset om man er logget ind. Ingen skemaændring og ingen nye pakker.
**Acceptkriterier:**
- [x] Indlogget bliver sendt til oversigten fra /login, /signup, /forgot og /resend (afprøvet)
- [x] Direkte indsendelse af login, mens man er logget ind, giver ingen ny session (afprøvet). Samme tjek er sat på tilmelding, men en direkte indsendelse af tilmelding er ikke afprøvet
- [x] Udloggede kan som før bruge siderne (afprøvet, og et almindeligt login virker)
**Til makker:** Intet.
**Opfølgning:** `/activate`, `/reset`, `/invite` og `/confirm-email` sender ikke indloggede væk med vilje. Accepterer en indlogget en invitation til et andet sted, får vedkommende en ny session der, og den gamle ligger tilbage til den udløber.

## 2026-12-28 23:15 · Abdulcelil Sekerci · TAB-91 – Sidemenu og skrivebordsvisning
**Status:** Færdig (kan sættes til Færdig, når den er set på en rigtig computer)
**Branch:** TAB-91-desktop-layout
**Ændret:** Fra 1024 px bredde har alle personalesider en fast sidemenu (`src/app/(staff)/sidebar.tsx`) med stedets navn og logo, Oversigt, Borde og QR-koder, Quizzer, Indstillinger og Log ud. Den aktuelle side er markeret (`sidebar-links.tsx`). Menuen vises kun for en indlogget quizmaster, der har valgt design, og aldrig på en telefon eller ved udskrift. `StaffLayout` giver plads til menuen, og `PageShell` bliver bredere, starter øverst og skjuler navnet i toppen, når menuen er der. Det virker for alle sider, der bruger `PageShell`, så jeg har ikke rettet i Enes' filer (`quizzes/**`, `quiz-nights/**`). Oversigten viser valgene i tre kolonner, og "Log ud" og "Tilbage til oversigten" er skjult på computer, fordi menuen har dem. Ikonerne til menuen ligger nu i `src/components/icons.tsx`. Telefonvisningen er uændret. Ingen skemaændring og ingen nye pakker.
**Acceptkriterier:**
- [x] Sidemenu på computer med den aktuelle side markeret (afprøvet på 1440 px: oversigt, borde, quizzer, indstillinger)
- [x] Kun for indloggede med valgt design, aldrig på telefon (afprøvet: login uden menu, 390 px uden menu)
- [x] Siderne er bredere og starter øverst (afprøvet)
- [x] Menuen skjules ved udskrift (afprøvet med print-medie)
- [x] Telefonvisningen er uændret (afprøvet på oversigten)
**Til makker:** Enes, dine sider har fået sidemenuen uden ændringer i dine filer. Har du "Tilbage"-knapper til oversigten, kan de skjules på computer med `group-has-[[data-sidebar]]/app:lg:hidden`. Quizaftenens styring og storskærmen er ikke afprøvet på computer med menuen.
**Opfølgning:** Indstillinger har stadig en liste som menu. En fast undermenu i siden ville passe bedre på computer. Tablets i bredformat under 1024 px får telefonvisningen.

## 2026-12-28 22:30 · Abdulcelil Sekerci · TAB-90 – Indstillinger delt op i afsnit
**Status:** Færdig (kan sættes til Færdig, når den er set på en rigtig telefon)
**Branch:** TAB-90-settings-sections (bygger på TAB-86, PR #31)
**Ændret:** `/settings` er nu en oversigt med fem valg: Design, Sted (navn og logo), Quizmastere, Min konto (e-mail og adgangskode) og Slet stedet (rød). Hvert emne har sin egen side (`/settings/design`, `venue`, `team`, `account`, `delete`) med "Tilbage til indstillinger" (`subpage.tsx`). Første gang efter aktivering ser man stadig kun designvalget med "Spring over". Ingen funktion er ændret, kun placeringen. Tilbage-knappen er flyttet fra designvælgeren til den fælles ramme. `saveDesign` og `skipDesign` kalder ikke længere `revalidatePath`: ellers erstattede siden sig selv med oversigten, før vælgeren nåede at åbne `/overview`. Vælgeren indlæser siden forfra i forvejen, så alt renderes alligevel. Ingen skemaændring og ingen nye pakker.
**Acceptkriterier:**
- [x] Oversigt med et valg for hvert emne (afprøvet på 390 px bredde)
- [x] Hvert emne har sin egen side med vej tilbage (afprøvet, også at siderne kræver login)
- [x] Første gang vælges design først, og man kan springe over (afprøvet)
- [x] Alt virker som før (afprøvet: omdøb af sted og gem af design fra de nye sider)
**Til makker:** Intet.
**Opfølgning:** Logo-upload, invitation og sletning af stedet er ikke afprøvet igen fra de nye sider (koden er uændret, kun flyttet). Ingen ikoner på valgene endnu.

## 2026-12-28 21:45 · Abdulcelil Sekerci · TAB-86 – Slet stedet og alle stedets data
**Status:** Færdig (kan sættes til Færdig, når den er testet på produktion)
**Branch:** TAB-86-delete-venue (bygger på TAB-85, PR #30)
**Ændret:** Nederst under Indstillinger er der "Slet stedet" med adgangskode og et flueben. `deleteVenue` i `src/lib/db/venue.ts` sletter alt, der hører til stedet, i én transaktion (svar, hold, quizaftener, quizzer med spørgsmål og svarmuligheder, borde, quizmastere med sessioner, logo, invitationer og stedet). Bagefter fjernes cookien, og brugeren sendes til login. Stedet kommer fra den indloggede bruger (N4), og adgangskoden er begrænset til 5 forkerte forsøg pr. 15 minutter. Beslutning 30 i `ARKITEKTUR.md`. Ingen skemaændring og ingen nye pakker. `deleteVenue` rører rækker i Enes' tabeller (`quiz`, `quiz_night`), men ikke hans filer.
**Acceptkriterier:**
- [x] Jeg kan slette stedet efter at have skrevet min adgangskode og bekræftet, at det ikke kan fortrydes (afprøvet: uden flueben og med forkert adgangskode slettes intet)
- [x] Alt, der hører til stedet, slettes: quizzer, spørgsmål, quizaftener, hold, svar, borde, logo, quizmastere og invitationer (afprøvet med data i alle tabeller: alle tæller 0 bagefter, og et andet sted er uændret)
- [x] Bagefter er jeg logget ud, og stedets QR-koder viser en pæn besked (afprøvet)
**Til makker:** Enes, kommer du med en ny tabel, der peger på `venue`, `quiz`, `quiz_night`, `team` eller `question`, så skriv det her, så jeg kan udvide `deleteVenue`. Ellers fejler sletningen (og ruller tilbage).
**Opfølgning:** Kørende quizaftener får ingen besked om, at stedet slettes. Backups indeholder stedets data, til de udløber.

## 2026-12-28 21:00 · Abdulcelil Sekerci · TAB-85 – Skift e-mail
**Status:** Færdig (kan sættes til Færdig, når den er testet på produktion)
**Branch:** TAB-85-change-email (bygger på TAB-84, PR #29)
**Ændret:** Under Indstillinger er der en sektion "E-mail" med ny e-mail og adgangskode. Kontoen ændres først, når linket i mailen til den nye adresse er bekræftet på `/confirm-email` (knap, ikke ved at åbne siden). Den nye tabel `email_change_token` (migration `0014`) gemmer kun en hash af nøglen, gyldig i 24 timer. Den gamle adresse får en besked om anmodningen. Er adressen optaget, er svaret det samme, og der sendes ingen mail. Højst 5 forkerte adgangskoder pr. 15 minutter. Beslutning 29 i `ARKITEKTUR.md`. Ingen nye pakker.
**Acceptkriterier:**
- [x] Jeg skriver en ny e-mail og min adgangskode. Den nye adresse bekræftes med et link, før den bruges til login (afprøvet)
- [x] Den gamle adresse virker, indtil den nye er bekræftet (afprøvet)
- [x] Er adressen optaget, afslører siden det ikke (afprøvet: samme svar og ingen mail; og en adresse, der optages i mellemtiden, afvises ved bekræftelsen)
**Til makker:** Intet. Ny migration (`0014`), så kør `npm run db:migrate`.
**Opfølgning:** Sessioner afsluttes ikke ved skift af e-mail. Mailen i produktion (Brevo) er ikke afprøvet med skift af e-mail, kun Mailpit lokalt.

## 2026-12-28 20:15 · Abdulcelil Sekerci · TAB-84 – Ret stedets navn
**Status:** Færdig (kan sættes til Færdig, når den er testet på produktion)
**Branch:** TAB-84-venue-name (bygger på TAB-83, PR #28)
**Ændret:** Under Indstillinger er der en sektion "Stedets navn" (2 til 100 tegn, mellemrum i enderne fjernes). Ny funktion `setVenueName` i `src/lib/db/venue.ts`, ny Server Action `saveVenueName` og `venue-name-form.tsx`. Stedet kommer fra den indloggede bruger (N4), og layoutet genindlæses, så navnet er rigtigt overalt. Ingen skemaændring, ingen nye pakker og ingen ny beslutning.
**Acceptkriterier:**
- [x] Jeg kan ændre stedets navn (2 til 100 tegn) (afprøvet: for kort afvises, æ og é virker, mellemrum fjernes)
- [~] Det nye navn vises med det samme på oversigten, holdenes telefoner og storskærmen. Oversigten og holdenes telefon er afprøvet. Storskærmen er Enes' side, og den læser stedets navn, så den burde følge med, men er ikke afprøvet.
**Til makker:** Intet.
**Opfølgning:** Serverens afvisning af mere end 100 tegn er ikke afprøvet gennem siden, fordi feltet selv stopper ved 100.

## 2026-12-28 19:45 · Abdulcelil Sekerci · TAB-83 – Omdøb og slet et bord
**Status:** Færdig (kan sættes til Færdig, når den er testet på produktion)
**Branch:** TAB-83-edit-tables (bygger på TAB-82, PR #27)
**Ændret:** På Borde-siden har hvert bord nu "Omdøb" (felt på stedet, navnet skal være unikt på stedet) og "Slet" (med et ekstra klik, `ConfirmForm`). Ny `src/app/(staff)/tables/table-row.tsx`, nye funktioner `renameTable` og `deleteTable` i `src/lib/db/tables.ts` og to nye Server Actions. Stedet er med i betingelsen, så et sted kun kan ændre sine egne borde (N4). QR-koden ændres ikke ved omdøb. Et bord, der har haft et hold, kan ikke slettes (beslutning 28). Ingen skemaændring og ingen nye pakker.
**Acceptkriterier:**
- [x] Jeg kan omdøbe et bord, og QR-koden virker stadig (afprøvet: samme `qr_token`, og den gamle kode åbner bordet)
- [x] Jeg kan slette et bord, der ikke har haft hold. Har bordet haft hold, får jeg en tydelig besked (afprøvet; beslutningen blev: kan ikke slettes, men omdøbes, se beslutning 28)
- [x] Et slettet bords QR-kode viser en pæn besked (afprøvet: "Vi kan ikke finde bordet")
**Til makker:** Intet.
**Opfølgning:** Et brugt bord kan ikke fjernes helt. Skal det kunne, skal vi vælge mellem kaskade og arkivering (beslutning 28). Testen af N4 er kun gjort på listen; selve betingelsen med stedet i `renameTable` og `deleteTable` er ikke afprøvet med et forfalsket id.

## 2026-12-28 19:00 · Abdulcelil Sekerci · TAB-82 – Fjern en quizmaster og træk en invitation tilbage
**Status:** Færdig (kan sættes til Færdig, når den er testet på produktion)
**Branch:** TAB-82-remove-quizmaster (bygger på TAB-81, PR #26)
**Ændret:** Under Indstillinger → Quizmastere har hver anden quizmaster en knap "Fjern" med et ekstra klik ("Er du sikker?", ny komponent `ConfirmForm` i `src/components/confirm-form.tsx`, som de næste CRUD-tickets også bruger). Fjernelsen sletter personens sessioner og aktiveringslinks og kontoen i én transaktion, og stedet er med i betingelsen, så et sted kun kan fjerne sine egne (N4). Åbne invitationer har "Send igen" (nyt link, det gamle virker ikke længere) og "Træk tilbage". Logikken til at invitere ligger nu i `inviteByEmail` i `src/lib/auth/invitation.ts`, så ny invitation og "send igen" bruger samme kode. Beslutning 26 er opdateret. Ingen skemaændring og ingen nye pakker.
**Acceptkriterier:**
- [x] Jeg kan fjerne en quizmaster fra stedet, og personens sessioner afsluttes med det samme (afprøvet: kontoen og sessionerne er væk, og personen kan ikke logge ind)
- [x] Jeg kan ikke fjerne den sidste quizmaster. Løst ved, at man ikke kan fjerne sig selv (der er ingen knap), så der er altid mindst én tilbage
- [x] Jeg kan trække en åben invitation tilbage, så linket ikke virker, og sende den igen (afprøvet: nyt link, gammelt link afvist, tilbagetrukket link afvist)
**Til makker:** Intet.
**Opfølgning:** Man kan ikke fjerne sig selv eller overdrage ejerskab (der er ingen roller).

## 2026-12-28 18:30 · Abdulcelil Sekerci · TAB-81 – Skift adgangskode
**Status:** Færdig (kan sættes til Færdig, når den er testet på produktion)
**Branch:** TAB-81-change-password (bygger på TAB-80, PR #25)
**Ændret:** Under Indstillinger er der en sektion "Adgangskode" med nuværende og ny adgangskode (8 til 200 tegn). Den nuværende adgangskode kontrolleres, højst 5 forkerte forsøg pr. 15 minutter. Efter skift slettes alle andre enheders sessioner (`deleteOtherSessions`), mens den enhed, man bruger, forbliver logget ind. Ny funktion `setPasswordHash` i `src/lib/db/staff.ts`. Beslutning 27 er udvidet. Ingen skemaændring og ingen nye pakker.
**Acceptkriterier:**
- [x] Jeg skal skrive min nuværende adgangskode og vælge en ny (8 til 200 tegn)
- [x] Efter skift er mine andre sessioner afsluttet, og jeg er stadig logget ind på denne (afprøvet med en ekstra session i databasen)
- [x] En forkert nuværende adgangskode giver en fejl og ændrer ikke noget
**Til makker:** Intet.
**Opfølgning:** Ingen mail til brugeren om, at adgangskoden er skiftet.

## 2026-12-28 18:00 · Abdulcelil Sekerci · TAB-80 – Nulstil glemt adgangskode
**Status:** Færdig (kan sættes til Færdig, når den er testet på produktion)
**Branch:** TAB-80-forgot-password
**Ændret:** Nyt link "Glemt adgangskode?" på login-siden. `/forgot` sender et engangslink (60 minutter, kun en hash gemmes i den nye tabel `password_reset_token`, migration `0013`), og `/reset` lader brugeren vælge en ny adgangskode. Siden svarer det samme, uanset om e-mailen har en konto. Alle kontoens sessioner slettes, når adgangskoden er skiftet. Grænse på 3 mails i timen pr. e-mail. Ny hjælpefunktion `deleteAllSessions` (og `deleteOtherSessions` til TAB-81) i `src/lib/auth/session.ts`. Beslutning 27 i `ARKITEKTUR.md`. Ingen nye pakker.
**Acceptkriterier:**
- [x] På login-siden kan jeg bede om et link til at nulstille adgangskoden med min e-mail
- [x] Siden svarer det samme, uanset om e-mailen har en konto (afprøvet: samme tekst, ingen mail til ukendt adresse)
- [x] Linket virker én gang og udløber efter kort tid (afprøvet: brugt link og udløbet link afvises)
- [x] Efter nulstilling er alle gamle sessioner afsluttet (afprøvet: en logget ind session sendes til login)
**Til makker:** Intet. Ny migration (`0013`), så kør `npm run db:migrate`.
**Opfølgning:**
- Kun aktiverede konti kan nulstille. En konto, der aldrig blev aktiveret, bruger "Send aktiveringsmailen igen".
- Mailen i produktion (Brevo) er ikke afprøvet med nulstilling, kun Mailpit lokalt.

## 2026-12-28 17:00 · Abdulcelil Sekerci · TAB-20 – Flere quizmastere på samme konto
**Status:** Færdig (kan sættes til Færdig, når den er testet på produktion)
**Branch:** TAB-20-multiple-staff
**Ændret:** Under Indstillinger er der en sektion "Quizmastere": den viser, hvem der har adgang og hvem der er inviteret, og et felt til at invitere en quizmaster med e-mail. Invitationen gemmes i den nye tabel `staff_invitation` (migration `0012`, kun en hash af nøglen, gyldig i 7 dage). Den inviterede får en mail med et link til `/invite`, vælger en adgangskode og trykker på en knap. Så oprettes kontoen på samme sted med e-mailen bekræftet, linket kan ikke bruges igen, og brugeren bliver logget ind. Der var ikke brug for ny logik i quizsiderne: quizzer, borde og indstillinger hører til stedet (`venue_id`), så alle med adgang ser og styrer det samme. `isValidEmail` er flyttet til `src/lib/auth/email.ts`, så to filer kan bruge den (lille ændring i `(staff)/actions.ts`). Beslutning 26 i `ARKITEKTUR.md`. Ingen nye pakker.
**Acceptkriterier:**
- [x] Stedet kan give en quizmaster adgang til kontoen (afprøvet: invitation, mail i Mailpit, kontoen oprettes, brugeren kan logge ind)
- [x] En quizmaster med adgang kan oprette og styre stedets quizzer (afprøvet: den inviterede ser stedets quiz og kan lave en ny, som stedets første bruger ser)
**Til makker:** Enes, intet at gøre. Der er en ny migration (`0012`), så kør `npm run db:migrate`. Dine sider bruger allerede stedet fra den indloggede bruger, og det er det, der gør, at alle på stedet ser de samme quizzer.
**Opfølgning:**
- Der er ingen måde at fjerne en quizmaster eller trække en invitation tilbage, kun at lade den udløbe. Alle med adgang kan også invitere flere (ingen roller).
- En e-mail med en konto kan ikke inviteres, fordi en konto hører til ét sted. Siden svarer det samme, så vi ikke afslører, hvilke e-mails der har en konto, men der sendes ingen mail.
- Afprøvet med den byggede app, en midlertidig database og Mailpit i headless Chrome. Mailen i produktion (Brevo) er ikke afprøvet med en invitation.

## 2026-12-28 15:00 · Abdulcelil Sekerci · TAB-18 – Stedets navn og logo
**Status:** I gang
**Branch:** TAB-18-venue-logo
**Ændret:** Stedet kan lægge et logo op under Indstillinger (ikke ved første besøg, hvor man kun vælger design), skifte det og fjerne det. Logoet gemmes i den nye tabel `venue_logo` (migration `0011`) og serveres af `/api/logo/[venueId]` med fast `Content-Type` og `nosniff`. Browseren gør billedet mindre, før det sendes (`src/lib/logo-client.ts`: højst 512 px, WebP eller JPEG, kilde op til 10 MB), og serveren tjekker bagefter de første bytes (PNG, JPEG eller WebP, ikke SVG) og højst 500 kB (`src/lib/logo.ts`). Komponenten `VenueHeader` (`src/components/venue-header.tsx`) viser navn og logo og står øverst på holdets telefon i alle fire tilstande. `findTableByToken` giver nu også logoets versionstal. Beslutning 25 i `ARKITEKTUR.md`. Ingen nye pakker.
**Acceptkriterier:**
- [x] Stedets navn og logo vises på holdenes telefoner (formindskelsen er afprøvet i Chrome, og logoruten er afprøvet mod en bygget app. Upload i Safari på iPhone og visning på en rigtig telefon er ikke testet endnu)
- [ ] Stedets navn og logo vises på storskærmen (mangler: Enes sætter `VenueHeader` på storskærmen)
**Til makker:** Enes, TAB-55: sæt `<VenueHeader venueId={...} name={...} logoVersion={...} />` fra `src/components/venue-header.tsx` på storskærmen. Stedets id og navn kender du allerede fra quizaftenen. `logoVersion` er `findLogoVersion(venueId)` fra `src/lib/db/venue.ts` (tidspunkt som tal, eller `undefined` uden logo). Der er en ny migration (`0011`), så kør `npm run db:migrate`.
**Opfølgning:**
- Test upload i Safari på iPhone med et stort billede. Gå over til `sharp` på serveren (se beslutning 25), hvis browserne giver problemer.
- Afvist i browsere, der ikke kan læse HEIC. En iPhone laver normalt selv JPEG, når filtypen ikke tillader HEIC.
- Selve uploadformularen i indstillingerne er ikke kørt end-to-end i en browser, kun formindskelsen og logoruten hver for sig.

## 2026-12-28 14:00 · Abdulcelil Sekerci · TAB-79 – Backup og gendannelse af databasen
**Status:** I gang
**Branch:** TAB-79-backup
**Ændret:** To scripts i `scripts/ops/`. `backup-db.sh` tager en `pg_dump` (custom-format) af databasen inde i Postgres-containeren, skriver den til en midlertidig fil, tjekker med `pg_restore --list`, at den kan læses, og flytter den først da på plads. Dumps ældre end 14 dage slettes. Mappen og filerne kan kun læses af root, fordi de indeholder e-mails og password-hashes. `restore-test.sh` gendanner den nyeste backup i en midlertidig database, sammenligner antal rækker i alle tabeller med den rigtige og sletter den midlertidige igen. På VM'en ligger scripts som `/usr/local/bin/tablefly-backup` og `/usr/local/bin/tablefly-restore-test`, og `/etc/cron.d/tablefly-backup` kører backuppen hver nat kl. 03:15 UTC. Backup-scriptet uploader desuden dumpet til Azure Blob Storage med `curl`, når `/etc/tablefly-backup.env` findes. Ny `docs/DRIFT.md` med hvordan man tjekker backuppen, afprøver den og gendanner. Beslutning 16 i `ARKITEKTUR.md` er opdateret med backup, gendannelse og VM-størrelsen og prisen. Ingen nye pakker, ingen skemaændringer.
**Acceptkriterier:** TAB-79 har ingen faste kriterier i Jira. Det vi har sat som mål:
- [x] Daglig backup af databasen (cron installeret og første backup taget: 32 kB, 13 tabeller)
- [x] Gendannelsen er afprøvet (`tablefly-restore-test` mod produktionsbackuppen: alle 13 tabeller har samme antal rækker som den rigtige database, og den midlertidige database er væk bagefter)
- [x] Backup uden for VM'en: hver backup uploades til Azure Blob Storage (kun skriveret, 30 dages lifecycle). Testet med en rigtig upload fra VM'en
- [ ] Det første natlige cron-kørsel skal kontrolleres i morgen (`sudo tail /var/log/tablefly-backup.log`)
- [ ] N6 målt mod produktion (sammen med Enes)
**Til makker:** Intet skal køres. Der er ændret på VM'en (scripts og cron), men ikke på appen. Læs `docs/DRIFT.md`, hvis du skal gendanne, mens jeg ikke er der.
**Opfølgning:**
- SAS-tokenen til uploaden udløber 31. januar 2027 og skal fornyes (står i `DRIFT.md`).
- Den fulde gendannelse (trin 4 til 6 i `DRIFT.md`: stop appen, slet og opret databasen, gendan, start) er ikke kørt på produktion, kun gendannelsen af dumpet.
- Der er ingen besked, hvis cron-kørslen eller uploaden fejler. Man skal selv kigge i loggen.

## 2026-12-28 13:00 · Abdulcelil Sekerci · TAB-15 – Stillingen vises ved bordene (del 3: holdets telefon)
**Status:** I gang
**Branch:** TAB-15-team-standings
**Ændret:** Holdets side (`/play/[token]`) viser nu stillingen, som Enes bad om i sin worklog-post. Ny `standing.tsx`: holdets egen placering i en sætning ("I er nr. 3 af 7 med 1 point") og de fem bedste hold under, med holdets egen række markeret. Er holdet uden for de fem bedste, kommer "..." og holdets egen række efter dem. Stillingen vises, når svarene er lukket (`closed`). Når quizzen er slut (`finished`), står der "Tak for i aften!" og "I blev nr. 3 af 7 med 1 point" med samme liste. Siden bruger `getStandings(team.quizNightId)` fra Enes' `standings.ts`, og `quizNightId` kommer fra holdet, som er fundet med cookien. En afsluttet quizaften er ikke længere "aktiv", så siden slår holdets egen quizaften op, når der ingen aktiv er. Holdets cookie skal høre til bordet, ellers bliver den ignoreret. Ingen skemaændringer, ingen migration og ingen nye pakker. Ændrer ikke i Enes' filer.
**Acceptkriterier:**
- [x] TAB-15: Stillingen vises ved bordene (afprøvet i Chrome mod produktionsbilledet med to telefon-profiler: skjult, mens spørgsmålet er åbent, vist i `closed` med rigtig placering for begge hold, `...` og egen række ved syv hold, "Tak for i aften!" med slutplacering i `finished`, en anden bords hold ser ikke stillingen, og en ny quizaften nulstiller siden til "Kom med")
- [ ] TAB-15 (N6): Svar hos quizmasteren inden for ét sekund er målt lokalt (Enes, median 50 ms). Målingen mod tablefly.projekter.tech er ikke lavet endnu
**Til makker:** Intet skal køres. Jeg har brugt `getStandings` uden at ændre den. Stillingen på telefonen kan ikke afsløre det rigtige svar, fordi svar på det åbne spørgsmål ikke tæller med (din kommentar i `standings.ts`).
**Opfølgning:**
- Holdet ser stillingen først, når quizmasteren viser svaret. I `open` er den skjult.
- Efter at en quiz er slut, kan holdet kun se slutstillingen, til holdets cookie udløber (24 timer) eller en ny quiz starter.

## 2026-12-27 18:50 · Enes · TAB-9 – Quizmaster får et AI-udkast (del 1: AI bag ét interface og test af tre modeller, med TAB-11)
**Status:** I gang
**Branch:** TAB-9-ai-model-test
**Ændret:** Ny mappe `src/lib/ai`. Alle AI-kald går gennem `generateQuiz(messages)`, der tager samtalen med quizmasteren og giver en quiz (titel og spørgsmål i samme form som `validateQuestion`) eller en fejl (`quota`, `timeout`, `provider` eller `format`) med svartid og tokens. Én lille adapter pr. udbyder (Groq, Gemini og Cohere) i `src/lib/ai/providers/`, kaldt med `fetch`, uden SDK'er. Udbyder og model vælges med `AI_PROVIDER` og `AI_MODEL`, og nøglerne læses kun i `src/lib/ai/config.ts`. Skemaet bruger `correctIndex` (0–3), så modellen ikke kan markere to rigtige svar. `parseQuizResponse` i `src/lib/ai/parse-quiz.ts` afgør, om formatet er gyldigt (JSON, skemaets felter, 1–20 spørgsmål), og sender hvert spørgsmål gennem `validateQuestion`, så der ikke er en særskilt AI-validering (beslutning 18). En modeltest i `scripts/ai-test/` sendte de samme 10 prompts i 3 runder til Gemini 3.5 Flash-Lite, gpt-oss-120b (Groq) og Command A+ (Cohere), 90 kald i alt, og resultaterne og to blinde scoringsark ligger i `docs/ai-test/`. Beslutning 24 i `ARKITEKTUR.md`. Ingen sider, ingen skemaændringer, ingen migration og ingen nye pakker.
**Acceptkriterier:**
- [ ] TAB-9: Quizmasteren kan vælge emne, antal spørgsmål og sværhedsgrad. Ikke lavet: siden kommer i del 2
- [ ] TAB-9: AI laver et udkast ud fra de valg. Delvist: `generateQuiz` laver et udkast ud fra quizmasterens fritekst (90 kald i testen, 84 gyldige og alle gyldige med det ønskede antal), men quizmasteren kan ikke se eller gemme det før del 2
- [ ] TAB-9 (N2): Nøglen findes kun på serveren. Delvist: nøglerne læses kun i `config.ts` på serveren, har ikke `NEXT_PUBLIC_`, sendes i en header og ikke i URL'en og fjernes fra fejltekster. Tjekket, at ingen nøgle står i `results.json`. Skal tjekkes i browseren, når siden findes (del 2)
- [x] TAB-11: Et AI-svar uden fire svarmuligheder bliver afvist (`parseQuizResponse` via `validateQuestion`, afprøvet med faste eksempler og fanget i testen, hvor Cohere svarede med fem svarmuligheder). Bliver først brugt i appen i del 2
- [x] TAB-11: Et AI-svar uden præcis ét rigtigt svar bliver afvist (`correctIndex` uden for 0–3 giver nul rigtige, som `validateQuestion` afviser, afprøvet med `correctIndex` 4 og 1.5)
**Modeltest (målt 27. december 2026 kl. 17:55–18:37):** Gyldigt format: Gemini 100 %, Groq 100 %, Cohere 96,7 %. Stabilitet: Gemini 83,3 % (5 × HTTP 503 "high demand"), Groq og Cohere 100 %. Median svartid: Gemini 2.844 ms, Groq 1.062 ms, Cohere 5.833 ms. 0 kvotefejl og 0 timeouts. Fakta, sprog og relevans er ikke scoret endnu. Alt står i `docs/ai-test/automatisk.csv`, og metoden og begrænsningerne (fx at Command A+ ikke kan køre uden tænkning) i Enes' forklaring.
**Til makker:**
- Nye miljøvariabler i `.env.example`: `AI_PROVIDER`, `AI_MODEL`, `GROQ_API_KEY`, `GEMINI_API_KEY` og `COHERE_API_KEY`. Du skal ikke sætte dem. Intet skal køres, og der er ingen skemaændringer.
- `CLAUDE.md`: AI-linjen er rettet (`AI_API_KEY` er væk, alle AI-kald går gennem `generateQuiz`, og Gemini bruges kun i testen), og `scripts/ai-test/**` og `docs/ai-test/**` står under mine filer.
- Testens resultater ligger i `docs/ai-test/`: `results.json`, `automatisk.csv`, `scoring-quiz.csv` og `scoring-spoergsmaal.csv`. `docs/ai-test/scoringsvejledning.md` forklarer, hvordan vi scorer. Du scorer fakta for Q16–Q30 og sprog og relevans for alle 30 quizzer. Nøglen (quiz-id til model) ligger kun hos mig uden for git og åbnes først, når vi begge er færdige.
**Opfølgning:**
- TAB-9 del 2: Bland svarmulighederne på serveren, før quizzen gemmes, fordi alle tre modeller placerer det rigtige svar skævt og næsten aldrig på D (2,7–5,8 % på D i testen, og Cohere satte det på A i 65,5 %).
- TAB-11: Overvej en regel mod ens svarmuligheder i `validateQuestion`. Formattjekket fanger dem ikke, og 5 spørgsmål i testen havde to ens svar (fx Spanien / Italien / Tyskland / Spanien).
- Titlens længde (1–80 tegn, `isValidTitle`) er ikke en del af formattjekket. Den tages med i del 2, når titlen gemmes.
- Modellen vælges efter analysen, som en ny beslutning i `ARKITEKTUR.md`. Gemini må ikke bruges i produktion (Googles vilkår for EØS).
- Groqs input-tokens svinger mellem cirka 547 og 1.058 for den samme prompt. Årsagen står ikke i Groqs dokumentation.

## 2026-12-27 15:30 · Enes · TAB-15 – Alle følger quizzen i realtid (del 2: svarstatus og stilling, med TAB-46, TAB-48 og TAB-50)
**Status:** I gang
**Branch:** TAB-15-standings
**Ændret:** Ny fil `src/lib/db/standings.ts` med tre læsefunktioner, der læser fra Abduls `team` og `answer` og aldrig skriver til dem: `listTeams` (holdene i den rækkefølge, de kom), `getAnswerStatus` (hvem der har svaret på det aktuelle spørgsmål, ikke hvad, og antallet af rigtige svar kun i `closed`) og `getStandings` (point = antal rigtige svar, hold uden svar får 0, delt placering 1, 1, 3 med SQL's `rank()`). Mens et spørgsmål er `open`, tæller svarene til det ikke med i stillingen, ellers ville stillingen afsløre det rigtige svar. Funktionerne tager kun `quizNightId`, så siden tjekker stedet først (N4). Styringssiden viser nu holdene i lobbyen, "X af Y hold har svaret" med ✓ eller "venter" pr. hold i `open` (TAB-46) og stillingen i `closed` og `finished` (ny `team-overview.tsx`). Knapperne fra TAB-14 er uændrede. Storskærmen viser holdnavnene i lobbyen, en tæller uden navne i `open`, "X af Y svarede rigtigt" og top 10 i `closed` og "Tak for i aften!" med hele stillingen og de tre første fremhævet i `finished` (TAB-48, TAB-50). Pladsen til TAB-55 er der stadig. `docs/ARKITEKTUR.md` har fået beslutning 23, og `CLAUDE.md` har fået `src/lib/db/standings.ts` under mine filer. Ingen skemaændringer, ingen migration og ingen nye pakker.
**Acceptkriterier:**
- [x] TAB-46: Quizmasteren kan se, hvilke hold der har svaret (afprøvet i Chrome mod produktionsbuildet med to "telefoner": ✓ kommer uden genindlæsning, også efter at en telefon har genindlæst midt i et spørgsmål)
- [x] TAB-48: Storskærmen viser spørgsmål og stilling (afprøvet: lobby, tæller i `open`, det rigtige svar og stillingen i `closed`, den endelige stilling i `finished`)
- [x] TAB-50: Holdnavnet vises i stillingen (afprøvet på styringssiden og storskærmen, også med lige point)
- [ ] TAB-15: Spørgsmål, svarstatus og stilling opdateres i realtid hos quizmasteren, ved bordene og på storskærmen. Delvist: hos quizmasteren og på storskærmen er det opfyldt, og bordene får spørgsmålet i realtid (TAB-47). Stillingen vises ikke ved bordene endnu (Abduls side, se "Til makker")
- [ ] TAB-15 (N6): Et afgivet svar vises hos quizmasteren inden for ét sekund. Lokalt opfyldt: et script med samme ur målte fra svaret til ✓ på quizmasterens side, median 50 ms og maks 77 ms over 20 runder mod `npm run start`. Målingen mod tablefly.projekter.tech er endnu ikke lavet og sker efter merge (to browservinduer på samme computer og en video med en rigtig telefon)
**Til makker:**
- Intet skal køres. Ingen skemaændringer.
- Stillingen ved bordene (TAB-15 siger "stilling ved bordene"): `getStandings(quizNightId)` fra `src/lib/db/standings.ts` er sikker at vise på holdets telefon, fordi svar på det åbne spørgsmål ikke tæller med. Så kan stillingen ikke afsløre det rigtige svar. Find dit hold i listen med `team.id` fra cookien, og vis fx "I er nr. 3 med 4 point" i `closed` og `finished`. `quizNightId` skal komme fra holdet, som du finder med cookien. Ret ikke i filen, sig til, hvis du mangler noget.
- `src/lib/db/standings.ts` læser fra `team` og `answer`. Ændrer du de tabeller (fx kolonnenavne), så sig til.
- TAB-50 er opfyldt af min stilling på styringssiden og storskærmen.
**Opfølgning:**
- Mange svar på én gang: hvert svar giver én `router.refresh()` hos quizmasteren og på storskærmen. Det er fint ved det antal borde, et sted har, men ved mange hold samtidig bør signalerne samles.
- Retter eller sletter man et spørgsmål efter en quizaften, slettes svarene til det også, og den gamle stilling ændrer sig. Kendt begrænsning til rapporten.
- Quizmasteren kan ikke fjerne et hold eller et upassende holdnavn.
- Styringssiden og storskærmen svarer med status 200 og siden "Quizaftenen findes ikke" (med `noindex`) og ikke 404 for et andet steds quizaften, fordi siderne streames. Der slipper ingen data ud. Sådan var det før TAB-15 del 2.
- N6 skal måles på tablefly.projekter.tech efter merge.

## 2026-12-22 15:00 · Abdulcelil Sekerci · TAB-17 – Hold kommer tilbage efter mistet forbindelse
**Status:** I gang
**Branch:** TAB-17-team-rejoin
**Ændret:** Ny tabel `team_session` (migration `0010`): en række pr. telefon, der hører til et hold (hash af cookie-nøglen). `team.token_hash` er fjernet. `createTeam` laver holdet og den første række i én transaktion, og `findTeamByToken` finder holdet via `team_session`. Ny `rejoinTeam` og `findTeamAtTable` i `teams.ts`, handlingen `rejoinQuiz` og knappen "Det er vores hold. Kom ind igen" (`RejoinForm`). Scanner en telefon uden holdets cookie et bord, der har et hold, står holdets navn på siden med knappen, og trykket giver telefonen en ny nøgle. Cookien sættes nu af `setTeamCookie` i `team-cookie.ts`. Beslutning 22 i `ARKITEKTUR.md`. Ingen nye pakker. En telefon, der kun mister nettet, hentede allerede siden igen (`useQuizNightEvents`, Enes), så det er ikke ændret.
**Acceptkriterier:**
- [x] Et bord, der mister forbindelsen, kan komme tilbage i quizzen (afprøvet i Chrome mod produktionsbilledet: en telefon uden cookie scanner bordet, ser holdets navn, trykker og er inde igen. Den første telefon virker stadig, og begge kan svare)
- [x] Holdet beholder sine point (afprøvet: holdets svar til spørgsmål 1 vises på den nye telefon, den kan ikke svare igen på det, og et svar til spørgsmål 2 fra den nye telefon er det samme holds svar. Der er ét hold og to svar i databasen. Point regnes ud fra svarene, så de følger med)
- [ ] Skal prøves på tablefly.projekter.tech med en rigtig telefon, hvor cookien er slettet eller i et privat vindue
**Til makker:** Migration `0010` skal køres (`npm run db:migrate`). `team` har ikke længere `token_hash`. Holdets cookie findes via `team_session`, så brug `findTeamByToken` og ikke en kolonne på `team`.
**Opfølgning:**
- Hold, der allerede findes i produktion (testhold), mister deres cookie ved migrationen og skal trykke "Kom ind igen" én gang.
- Enhver, der kan scanne koden ved bordet, kan komme ind på holdet. Quizmasteren kan ikke se eller fjerne telefoner.
- Cookien gælder 24 timer. Er quizzen længere, skal holdet trykke "Kom ind igen".

## 2026-12-22 04:00 · Abdulcelil Sekerci · TAB-13 – Ét svar pr. hold pr. spørgsmål
**Status:** I gang
**Branch:** TAB-13-one-answer-per-question
**Ændret:** Ny tabel `answer` (migration `0009`): ét svar pr. hold pr. spørgsmål (unik nøgle på `team_id` og `question_id`) og den sammensatte fremmednøgle (`answer_option_id`, `question_id`) til `answer_option`, så en svarmulighed altid hører til spørgsmålet. Svarene slettes sammen med spørgsmålet (`ON DELETE CASCADE`), som svarmulighederne allerede gør. `src/lib/db/answers.ts`: `submitAnswer` er én `INSERT ... SELECT`, hvor quizaftenen skal have status `open`, spørgsmålet skal være det aktuelle, og svarmuligheden skal høre til det. Det eneste, klienten sender, er spørgsmålets id og svarmulighedens id. Holdet og quizaftenen kommer fra cookien. Efter et gemt svar kalder den `publish(quizNightId)` (N6). `findAnswer` viser holdets eget svar. På `/play/[token]` viser holdets side nu spørgsmålet og de fire svarmuligheder (fra `getQuizNightForTeams`, uden det rigtige svar), og når holdet har svaret, hvad det svarede. Er svarene lukket, står der det. Ingen nye pakker.
**Acceptkriterier:**
- [x] Hvert bord er ét hold (TAB-12: unik nøgle på quizaften og bord)
- [x] Holdet kan afgive ét svar pr. spørgsmål (afprøvet i Chrome mod produktionsbilledet med to telefon-profiler: spørgsmål 1 og 2 giver hver ét svar)
- [x] Holdet kan ikke svare igen på det samme spørgsmål (afprøvet: to tryk i samme øjeblik giver én række, efter genindlæsning er knapperne væk, en gammel side efter lukning afvises, og en svarmulighed fra et andet spørgsmål afvises)
- [ ] Skal prøves på tablefly.projekter.tech med en rigtig quizaften styret fra Enes' side
**N6 (svar hos quizmasteren inden for ét sekund):** Signalet på quizaftenens kanal kom 64 ms efter et tryk (lokalt, målt i Chrome mod `/api/events/[quizNightId]`). Selve visningen hos quizmasteren mangler, til Enes læser `answer` (TAB-15 del 2), så N6 er først opfyldt helt da.
**Til makker (Enes):** Migration `0009` skal køres (`npm run db:migrate`). `answer` og `team` findes nu. Til svarstatus og stilling: `team.name` er holdets eget navn (TAB-16) og skal stå ud for hvert holds point i stillingen (TAB-50, som i Jira står på Abdul, men koden ligger i dine filer). Stillingen skal regnes ud fra `answer` og `answer_option.is_correct`. `publish` kaldes allerede, når et svar er gemt. Holdets telefon viser selv spørgsmålet, når `current_question_id` ændres og `publish` kaldes. Hvis du sletter et spørgsmål, slettes holdenes svar til det også.
**Opfølgning:**
- TAB-47 (holdene ser nyt spørgsmål): holdets telefon viser spørgsmålet og følger med i realtid, da det var nødvendigt for at kunne svare. Tjek, om der er mere i TAB-47.
- Holdets telefon viser ikke, om svaret var rigtigt. Det vises på storskærmen (Enes).
- To telefoner ved samme bord kan ikke svare (kun den, der har holdets cookie). TAB-17 løser, hvordan en telefon kommer tilbage.

## 2026-12-22 03:00 · Abdulcelil Sekerci · TAB-16 – Holdet vælger et holdnavn
**Status:** I gang
**Branch:** TAB-16-team-name
**Ændret:** Holdet skriver sit holdnavn i "Kom med"-trinnet på `/play/[token]` (feltet `Field`, `JoinForm` bruger nu `useActionState`). `src/lib/team-name.ts` (`parseTeamName`) tjekker navnet på serveren: 2 til 30 tegn efter at mellemrum er samlet, og ingen kontroltegn. Æ, ø og å er tilladt. Er navnet ugyldigt, eller har et andet hold i samme quizaften det allerede, står der en fejl, og det skrevne står stadig i feltet. Migration `0008`: unikt indeks på (`quiz_night_id`, `lower(name)`), så to hold ikke ser ens ud i stillingen, uanset store og små bogstaver. `createTeam` bruger `onConflictDoNothing()` uden mål, og handlingen skelner bagefter med `tableHasTeam` mellem "bordet er med" og "navnet er taget". I stedet for bordets navn er holdnavnet nu det, holdet har skrevet. Ingen nye pakker.
**Acceptkriterier:**
- [x] Holdet kan selv skrive sit holdnavn (afprøvet i Chrome mod produktionsbilledet med to telefon-profiler: tomt navn, ét tegn, gyldigt navn med flere mellemrum og æ/ø, samme navn med andre bogstaver afvises, andet navn accepteres, genindlæsning)
- [x] Holdnavnet kræver ingen personoplysninger (N3): feltet beder om et opfundet navn, og kun navnet gemmes. Serveren kan ikke afgøre, om et navn er en persons navn, så det er en opfordring og ikke et tjek
**Til makker:** Migration `0008` skal køres (`npm run db:migrate`). `team.name` er nu holdets eget navn og kan vises på storskærmen og i stillingen (TAB-50). Navnet kan komme fra en hvilken som helst telefon ved bordet, og det kommer ud på storskærmen uden filtrering.
**Opfølgning:**
- Holdet kan ikke rette sit navn bagefter. En tastefejl bliver stående, til quizaftenen er slut.
- Holdnavnet vises i stillingen (TAB-50, Enes' side), når svar og stilling findes.
- Intet filter mod upassende holdnavne. Quizmasteren kan ikke fjerne et hold i dag.

## 2026-12-22 02:00 · Abdulcelil Sekerci · TAB-12 – Hold deltager ved at scanne QR-koden
**Status:** Færdig
**Branch:** TAB-12-join-via-qr
**Ændret:** Ny tabel `team` (migration `0007`): ét hold pr. bord pr. quizaften (unik nøgle), `name` (starter som bordets navn), og `token_hash` (hash af cookie-nøglen). `src/lib/db/teams.ts`: `createTeam`, `findTeamByToken`, `tableHasTeam`. `findTableByToken` giver nu også `tableId` og `venueId` (kun til serveren). På `/play/[token]`: uden aktiv quizaften står der, at der ingen quiz er i gang. Ellers kan holdet trykke "Kom med i quizzen", og serverhandlingen `joinQuiz` finder bordet ud fra QR-nøglen og quizaftenen ud fra bordets sted (`findActiveQuizNight`), laver holdet, lægger en `httpOnly`-cookie og kalder `publish(quizNightId)`. Har telefonen et hold i den aktive quizaften ved det bord, vises holdet og `<LiveRefresh>`. Er bordet allerede med fra en anden telefon, står der det. Beslutning 21 i `ARKITEKTUR.md`. Ingen nye pakker. Holdets knap er et tryk og ikke en GET, så en forhåndshentning af linket ikke kan oprette hold.
**Acceptkriterier:**
- [x] Holdet kommer med i quizzen ved at scanne bordets QR-kode (afprøvet i Chrome mod produktionsbilledet med to telefon-profiler: uden quizaften, med quizaften, tryk, genindlæsning, anden telefon ved samme bord, andet bord, ugyldig nøgle)
- [x] Det virker i browseren på en almindelig smartphone, uden app (N1): afprøvet i Chromes telefonvisning (390 px, ingen vandret rulning, knap på 44 px) og bagefter på en rigtig telefon på tablefly.projekter.tech
- [x] Holdet skal ikke oprette en profil eller opgive personoplysninger (N3): kun et tilfældigt token og bordets navn gemmes
**Til makker:** Migration `0007` skal køres (`npm run db:migrate`). `team` findes nu, så svarstatus og stilling kan læse fra den. Siden følger quizaften med `<LiveRefresh>`, og holdets spørgsmål kommer i TAB-47.
**Opfølgning:**
- TAB-17: hører en telefon ikke til holdet (mistet cookie, ny telefon), kan den ikke komme med igen. I dag står der bare, at bordet er med.
- TAB-16: holdet vælger sit navn (i dag bordets navn). TAB-47: holdet ser spørgsmålet. TAB-13: svar.
- Uden aktiv quizaften opdateres siden ikke af sig selv, når quizzen oprettes. Gæsten skal genindlæse eller scanne igen.

## 2026-12-22 01:00 · Abdulcelil Sekerci · TAB-69 – Indstillinger virker efter "Spring over" og bekræft
**Status:** I gang
**Branch:** TAB-69-fix-settings-link
**Ændret:** PR #13 løste, at stedet ikke blev sendt til oversigten, men skabte en ny fejl: bagefter virkede linket "Indstillinger" ikke (man røg tilbage på oversigten). Årsagen er, at Next holder siden i live i baggrunden og at routeren (`router.push`) bagefter viste et gammelt svar og endte på `/settings` igen. Nu sender `design-picker.tsx` stedet videre med en almindelig sideindlæsning (`window.location.href = "/overview"`), når handlingen har svaret `saved`. Så får siden altid friske data, og den gamle side bliver droppet. Ingen nye pakker og ingen skemaændringer.
**Acceptkriterier:** (rettelse, ingen nye kriterier)
- [x] Efter "Bekræft for hele stedet" og efter "Spring over" ender stedet på oversigten (afprøvet i Chrome mod produktionsbilledet, hele rækkefølgen fra opret konto)
- [x] Linket "Indstillinger" åbner bagefter Indstillinger, og det valgte design er markeret (afprøvet)
- [x] Skifter man design senere, ender man på oversigten, og Indstillinger viser det nye design (afprøvet)
- [ ] Skal bekræftes på tablefly.projekter.tech efter deploy (bag Cloudflare)
**Til makker:** Intet skal køres.
**Opfølgning:** `router.push` efter en handling, der ligger på en side Next holder i live, kan ende tilbage på siden. Brug en almindelig sideindlæsning, hvis det sker igen.

## 2026-12-22 00:10 · Abdulcelil Sekerci · TAB-69 – Indstillinger sender stedet videre til oversigten
**Status:** I gang
**Branch:** TAB-69-fix-settings-navigation
**Ændret:** Efter "Bekræft for hele stedet" blev stedet i Indstillinger på den rigtige server, selvom designet blev gemt. Serveren svarede med `x-action-redirect: /overview`, men browseren fulgte den ikke, når man kom fra login (loginhandlingen sender til `/overview`, som sender videre til `/settings`, og routeren beholdt et gammelt svar for `/overview`). Fejlen opstod kun i den fulde rækkefølge: opret konto, aktivér, log ind, vælg design, bekræft. Når jeg startede direkte på siden, virkede det. Nu returnerer `saveDesign` og `skipDesign` `{ saved: true }` i stedet for at kalde `redirect`, og `design-picker.tsx` sender selv stedet til `/overview` med `router.push`, når det ser "saved". "Spring over" bruger nu sin egen `useActionState`. Ingen nye pakker og ingen skemaændringer.
**Acceptkriterier:** (rettelse, ingen nye kriterier)
- [x] Efter "Bekræft for hele stedet" ender stedet på oversigten (afprøvet i Chrome mod produktionsbilledet: opret konto, aktivér via mail, log ind, vælg design, bekræft. Det gamle billede blev i Indstillinger, det nye gik til `/overview`)
- [x] "Spring over" på første besøg ender på oversigten (samme afprøvning)
- [x] Skifter man design senere og åbner Indstillinger igen, er det nye design valgt (afprøvet)
- [ ] Skal bekræftes på tablefly.projekter.tech efter deploy (bag Cloudflare)
**Til makker:** Intet skal køres. Bruger du `redirect()` i en handling lige efter et login, så vær opmærksom på, at routeren kan beholde et gammelt svar. Lad siden selv navigere med `router.push`, når handlingen svarer.
**Opfølgning:** Test af hele flowet (opret konto til svar) bør laves i en rigtig browser, før noget andet deployes, fordi fejlen ikke viste sig, når jeg testede enkeltdele.

## 2026-12-21 22:30 · Abdulcelil Sekerci · TAB-69 – Rettelse af Indstillinger i produktion
**Status:** I gang
**Branch:** TAB-69-fix-settings-redirect
**Ændret:** To fejl fundet på den rigtige server (tablefly.projekter.tech). (1) Efter "Bekræft for hele stedet" blev stedet i Indstillinger i stedet for at gå til oversigten. Årsagen var `new Date()` i `getCurrentStaffUser` (`src/lib/auth/session.ts`): Next afviser et tidsstempel i en side, der forudgenereres (forhåndshentning), og loggen viste fejlen "unstable value `new Date()` while prerendering" for `/overview`, `/settings`, `/tables` og `/tables/print`. Jeg fandt den præcise linje ved at slå fejlens placering op i det byggede billede. Nu læser databasen uret (`now() at time zone 'utc'`), så siderne kan forudgenereres. (2) Indstillinger viste det gamle design, når man kom tilbage efter at have gemt. Årsagen var vores eget `useEffect([current])` i `design-picker.tsx`: når det gemte design ændrede sig, kørte oprydningen og satte valget tilbage til det gamle. Nu er valget `null`, indtil man prøver et design (`tried ?? current`), så et nyt gemt design aldrig kan overskrives, og oprydningen kører kun, når siden forlades. Ingen nye pakker og ingen skemaændringer.
**Acceptkriterier:** (rettelse, ingen nye kriterier)
- [x] Siderne giver ikke længere `new Date()`-fejlen (afprøvet mod produktionsbilledet lokalt med en login-cookie: personalesiderne svarer, en udløbet session afvises, en frisk session accepteres, og loggen har 0 fejl)
- [ ] Efter gem sendes stedet til oversigten, og Indstillinger viser det gemte design bagefter (kan kun ses i en browser: skal afprøves på tablefly.projekter.tech efter deploy)
**Til makker:** Intet skal køres. Tidsstempler i sider, der bliver vist (ikke i handlinger), skal komme fra databasen eller stå efter `await connection()`, ellers fejler siden i produktion, men ikke i `npm run dev`.
**Opfølgning:** Jeg kunne ikke fremprovokere selve forhåndshentningen uden en browser, så sammenhængen mellem fejlen og den manglende omdirigering er en vurdering, ikke bevist. Aktiveringssiden og `verification.ts` bruger `new Date()` i handlinger, og det er ikke et problem.


## 2026-12-21 00:30 · Enes · TAB-15 – Alle følger quizzen i realtid (del 1: realtid og storskærm)
**Status:** I gang
**Branch:** TAB-15-realtime-screen
**Ændret:** Realtid i `src/lib/realtime`: `publish` og `subscribe` (`channels.ts`) med én kanal pr. quizaften i hukommelsen, klient-hooket `useQuizNightEvents` og komponenten `<LiveRefresh>`. SSE-endepunktet `/api/events/[quizNightId]` sender kun signalet `data: changed` og ingen data, plus `: ping` hvert 25. sekund. De fire overgange i `quiz-nights.ts` kalder `publish`, når rækken blev ændret. Ny storskærm `/screen/[quizNightId]` (TAB-48, del 1) med stedets design og `getQuizNightForScreen`, som kun giver det rigtige svar i `closed`. Styringssiden følger med i realtid og har fået "Åbn storskærm". Knappen "Luk for svar" hedder nu "Vis svar" og har en hjælpetekst om, at holdene ikke kan svare længere, og at det rigtige svar vises på storskærmen. Det er stadig den knap, der opfylder TAB-45 (lukke for svar), og den kalder stadig `closeAnswers`. Den har fået et nyt navn, fordi det samme klik nu også viser svaret for hele rummet, og det er det, quizmasteren tænker på. Statusteksten i `closed` hedder derfor "Svaret vises". `docs/ARKITEKTUR.md` har fået beslutning 20. Ingen migration og ingen nye pakker. Afprøvet med curl og et Node-script mod dev-serveren og produktionsbuildet (signal 7–20 ms efter klik, SSE ikke gzippet, intet rigtigt svar i `open`, et andet sted og logget ud afvist) og i browseren, også med genstart af serveren midt i en quiz.
**Acceptkriterier:**
- [ ] Spørgsmål, svarstatus og stilling opdateres i realtid hos quizmasteren, ved bordene og på storskærmen: delvist. Spørgsmål og status opdateres hos quizmasteren og på storskærmen. Bordene mangler (TAB-47, Abdul, byggestenene er klar), og svarstatus og stilling kræver `team` og `answer` (del 2)
- [ ] Et afgivet svar vises hos quizmasteren inden for ét sekund (N6): venter på TAB-13. Et signal når frem 7–20 ms efter et klik lokalt, men et svar fra et hold kan ikke måles endnu
**Til makker:**
- `CLAUDE.md` har i et separat commit i denne pull request fået tre nye afsnit: "Fordeling: hvem ejer hvad", "Hvor vores dele mødes" og "Migrationer". Det er den fordeling, vi har aftalt, så din Claude kender den også. Læs dem.
- TAB-47: Sæt `<LiveRefresh quizNightId={...} />` (fra `src/lib/realtime/live-refresh.tsx`) på holdets side. Så henter siden sig selv igen ved hver ændring og når forbindelsen kommer tilbage, hvilket også hjælper TAB-17. Vis den ikke, når quizaftenen er `finished`, så lukker forbindelsen.
- Kald `publish(quizNightId)` (fra `src/lib/realtime/channels.ts`), når et hold kommer ind (TAB-12 og TAB-16), og når et svar er gemt (TAB-13). Kald den kun, når noget faktisk blev gemt.
- `quizNightId` skal komme fra holdet, som er fundet med cookien, aldrig fra klienten.
- Endepunktet `/api/events/[quizNightId]` kræver ikke login, så holdets telefon kan lytte. Det er sikkert, fordi signalet ikke indeholder data (beslutning 20).
- TAB-55: Storskærmen i `src/app/screen/[quizNightId]/page.tsx` har en kommentar, hvor din komponent med stedets navn og logo skal ind. Jeg sætter den på, når den findes.
- Storskærmen bruger `<DesignStyle>`, så TAB-78 er opfyldt for den.
**Opfølgning:**
- Del 2 af TAB-15, når TAB-13 er merget: stillingen, holdene i lobbyen, hvem der har svaret (TAB-46) og målingen af N6.
- Navn og logo på storskærmen (TAB-55, Abdul).
- Flere instanser kræver, at realtid flyttes til Redis eller Postgres `LISTEN/NOTIFY` (kun `channels.ts` skal ændres). Det er ikke med, jf. beslutning 1 og 16.
- Heartbeat og genåbning efter 502 er ikke afprøvet bag Cloudflare og Traefik. Det bør prøves, når appen er deployet.

## 2026-12-19 22:45 · Enes · TAB-14 – Som quizmaster vil jeg kunne styre quizzen
**Status:** I gang
**Branch:** TAB-14-quiz-control
**Ændret:** Tabellen `quiz_night` (migration `0006`). `src/lib/db/quiz-nights.ts` har én funktion pr. overgang og to funktioner til holdenes side. Styringssiden `/quiz-nights/[quizNightId]` med Server Actions. "Start en quizaften" på quizsiden og "Quizaften i gang" øverst på `/quizzes`. Spørgsmål kan ikke ændres, mens quizzen spilles, men titlen kan. `docs/ARKITEKTUR.md` har fået beslutning 19. Ingen nye pakker. Afprøvet med midlertidige scripts mod databasen, også med samtidige klik, og i Chrome i 390 px bredde mod dev-serveren og produktionsbuildet.
**Acceptkriterier:**
- [x] Quizmasteren kan starte quizzen (TAB-43)
- [x] Quizmasteren kan vise næste spørgsmål (TAB-44)
- [x] Quizmasteren kan lukke for svar (TAB-45)
- [ ] Quizmasteren kan se, hvilke hold der har svaret (TAB-46): venter på `team` og `answer` (TAB-12, TAB-13) og laves sammen med TAB-15
**Til makker:**
- Kør `npm run db:migrate`, der er en ny tabel `quiz_night`. Hent `main`, før du laver din næste migration, ellers får vi begge nummer `0006`.
- Status er `lobby` (holdene kan komme ind, intet spørgsmål), `open` (der kan svares), `closed` (lukket for svar) eller `finished` (slut).
- Et sted har højst én aktiv quizaften, altså én, der ikke er `finished`. Databasen sikrer det.
- TAB-12: `findActiveQuizNight(venueId)` i `src/lib/db/quiz-nights.ts` giver den quizaften, holdet skal oprettes i, eller `undefined`. Find `venueId` ud fra bordets token. `findTableByToken` returnerer det ikke i dag.
- TAB-12 og TAB-13: `getQuizNightForTeams(quizNightId)` giver status og det aktuelle spørgsmål uden det rigtige svar. Tag kun imod et svar, når status er `open`, og svaret gælder `currentQuestion.id`. Funktionen tjekker ikke stedet, så id'et skal komme fra holdet, du finder med cookien, og aldrig fra klienten.
- Dit `team` skal have en fremmednøgle til `quiz_night`.
**Opfølgning:**
- Realtid og storskærm (TAB-15). Overgangene har en kommentar, hvor den nye tilstand skal sendes ud. Indtil da opdaterer styringssiden sig ikke selv, hvis noget ændres i en anden fane.
- Tjek, at alle spørgsmål er godkendt, før en quizaften kan oprettes (TAB-35 under TAB-10). Det hører til i `createQuizNight`.
- Når en quizaften er slut, kan spørgsmålene rettes og slettes igen. Det kan ændre gamle resultater, så vi skal tage stilling til det, når `answer` laves (TAB-13).

## 2026-12-19 15:45 · Enes · TAB-8 – Som quizmaster vil jeg kunne lave min egen quiz
**Status:** Færdig
**Branch:** TAB-8-quiz-editor
**Ændret:** Tabellerne `quiz`, `question` og `answer_option` (migration `0005`). `src/lib/quiz/validate-question.ts` er den fælles regel for et gyldigt spørgsmål, og `src/lib/db/quizzes.ts` har databasefunktionerne, som alle filtrerer på stedet. Nye sider under `/quizzes`: liste og opret, ret quiz, nyt spørgsmål og ret/slet spørgsmål, med Server Actions i `src/app/(staff)/quizzes/actions.ts`. `reset-on-visit.tsx` starter formularerne forfra ved hvert besøg, fordi `cacheComponents` ellers viser gamle værdier. `docs/ARKITEKTUR.md` har fået beslutning 18. Ingen nye pakker. Afprøvet i Chrome i 390 px bredde, både mod dev-serveren og produktionsbuildet.
**Acceptkriterier:**
- [x] Quizmasteren kan oprette en ny quiz og tilføje spørgsmål (TAB-28)
- [x] Hvert spørgsmål har fire svarmuligheder og ét rigtigt svar (TAB-29): tjekkes på serveren, og databasen afviser to rigtige svar
- [x] Quizmasteren kan rette i quizzen og gemme den (TAB-30)
**Til makker:** Kør `npm run db:migrate`, der er tre nye tabeller. Den unikke nøgle på `answer_option` (`id`, `question_id`) er klar til den sammensatte fremmednøgle i din `answer`. Jeg har tilføjet linket "Quizzer" i `src/app/(staff)/overview/page.tsx` (kun importen af ikonet og linket). N4 er nu også afprøvet for quizzer: et andet sted kan hverken se eller ændre dem (TAB-6/TAB-24).
**Opfølgning:**
- Slette en hel quiz, ændre rækkefølgen af spørgsmål og runder (TAB-21). AI-udkast og godkendelse (TAB-9, TAB-10, TAB-11).
- En quiz, der er spillet eller i gang, bør nok låses for ændringer, når quizaftener findes (TAB-14).
- Next logger "unstable value `new Date()`" på alle sider med login, både i dev og i produktionens serverlog. Det kommer fra `getCurrentStaffUser` i `src/lib/auth/session.ts`. Siderne virker.
- `npm install` melder 6 sårbarheder: 1 kritisk (`cross-spawn`), 4 moderate (`esbuild` via `drizzle-kit`) og 1 lav (`minimatch`). De er ikke rettet her.
- `package-lock.json` på `main` mangler `engines` fra `package.json`, så `npm install` ændrer filen hos alle.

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
