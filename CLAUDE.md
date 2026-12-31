# Tablefly Quiz – regler for Claude

@AGENTS.md

## Projektet
Tablefly Quiz er en whitelabel pubquiz til caféer og barer. Hvert bord deltager som ét hold ved at scanne bordets QR-kode i telefonens browser, uden app og uden login. Quizmasteren laver quizzer selv eller får et udkast fra AI og godkender det. En storskærm viser spørgsmål og stilling.
Det er vores hovedopgave på datamatikeruddannelsen med aflevering 8. januar 2027. Byg kun det, kravene og den aktuelle ticket kræver.

## Teknologi
- Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind 4. Læs `AGENTS.md`: denne Next.js-version afviger fra ældre vejledninger.
- PostgreSQL med Drizzle ORM. Lokalt kører databasen i Docker (`docker compose up -d`), og migrationer genereres og køres med `npm run db:generate` og `npm run db:migrate`.
- Hosting: forventet Dokploy på egen VPS som én enkelt instans.
- Login kun for personale (`StaffUser`): adgangskoder hashes med argon2, og sessionen er et tilfældigt token i en httpOnly-cookie, hvor databasen kun gemmer en hash (tabellen `session`). Kontoen skal aktiveres via en mail, før man kan logge ind. Gæster logger aldrig ind. Alle personalesider og handlinger starter med `requireStaffUser()` i `src/lib/auth/session.ts`.
- Mail: sendes over SMTP med nodemailer. Lokalt fanger Mailpit alle mails på http://localhost:8025, og i produktion bruger vi Brevo. Opsætningen ligger i miljøvariabler (se `.env.example`) og aldrig i koden.
- Design: brug komponenterne i `src/components` og designvariablerne (`bg-page`, `bg-card`, `text-ink`, `text-muted`, `bg-accent`, `text-danger` osv.), aldrig rå farver. Standarddesignet er "Legende og farverig".
- Vores arkitekturvalg og de alternativer, vi fravalgte, står i `docs/ARKITEKTUR.md`. Tilføj en ny beslutning dér, når vi vælger noget, der er svært at ændre senere.
- Realtid: Server-Sent Events fra en route handler, én kanal pr. quizaften. Handlinger fra klienter (svar, start, næste, luk) sendes som almindelige POST-kald.
- AI: Alle AI-kald går gennem `generateQuiz` i `src/lib/ai` og kører kun på serveren. Siderne bruger `generateQuizWithFallback`, der kalder udbyderen fra `AI_PROVIDER` og `AI_MODEL` og én gang reserven fra `AI_FALLBACK_PROVIDER` og `AI_FALLBACK_MODEL`, hvis udbyderen har travlt eller fejler. Udbyderne er `groq`, `gemini` og `cohere`, og nøglerne ligger i `GROQ_API_KEY`, `GEMINI_API_KEY` og `COHERE_API_KEY` (se `.env.example`). Ingen af dem må have `NEXT_PUBLIC_`-præfiks. Valgt: Gemini 3.5 Flash-Lite med Groq (gpt-oss-120b) som reserve (`docs/ARKITEKTUR.md`, beslutning 32). Googles vilkår tillader kun betalt Gemini i en app for brugere i EØS, så rigtig drift kræver en betalt Gemini-nøgle.

## Mappestruktur
```
src/
  app/
    (staff)/                 login, oversigt, quiz-editor, AI-udkast, styring af quizaften
    play/[token]/            bordets svarskærm (åbnes via QR-koden)
    screen/[quizNightId]/    storskærm
    api/                     route handlers: svar, SSE-events, AI
  components/                genbrugelige UI-komponenter
  lib/
    db/                      databaseforbindelse, skema og forespørgsler
    auth/                    hashing, sessioner, aktivering via mail og begrænsning af loginforsøg
    mail/                    afsendelse af mail (SMTP)
    realtime/                SSE-kanaler pr. quizaften
    ai/                      AI-klient og validering af AI-svar
drizzle/                     migrationer (genereres, redigeres ikke i hånden)
compose.yaml                 Postgres og Mailpit til lokal udvikling
.env.example                 hvilke miljøvariabler der skal sættes i .env.local
docs/
  WORKLOG.md                 fælles log for os begge
  ARKITEKTUR.md              arkitekturbeslutninger
```

## Datamodel (navne på engelsk)
Venue, StaffUser, Table, Quiz, Question, AnswerOption, QuizNight, Team, Answer.
- `Question.status`: 'draft' eller 'approved'. `Question.source`: 'manual' eller 'ai'.
- Et spørgsmål har præcis fire `AnswerOption`, og præcis én har `is_correct = true`.
- `Team` er unik på (`quiz_night_id`, `table_id`): ét hold pr. bord pr. quizaften.
- `Answer` er unik på (`team_id`, `question_id`). En sammensat fremmednøgle (`answer_option_id`, `question_id`) sikrer, at svarmuligheden hører til spørgsmålet.
- `Table.qr_token` er tilfældig og ikke til at gætte.
- Stillingen beregnes ud fra svarene og gemmes ikke.

## Sikkerhed
- Valider alt input på serveren.
- Stol aldrig på et hold-, bord- eller sted-id fra klienten. Find holdet ud fra cookien og stedet ud fra den indloggede bruger.
- Et sted må kun se og ændre sine egne data (N4).
- Hold opgiver ingen personoplysninger, kun et holdnavn (N3).

## Sådan koder du
- Hold det simpelt: små, læsbare funktioner og ingen abstraktioner, før de er nødvendige.
- Lav kun det, den aktuelle ticket kræver. Ser du noget andet, der bør laves, så skriv det under "Opfølgning" i worklog i stedet for at lave det.
- Tilføj ikke nye npm-pakker uden at spørge først.
- TypeScript strict og ingen `any`.
- Kode, navne og kommentarer skrives på engelsk. Worklog skrives på dansk.
- Kommentarer kun hvor *hvorfor* ikke er indlysende.
- Ændr ikke i kode, der hører til en anden ticket, uden at sige det først.

## Arbejdsgang: vi er to, der koder med hver sin Claude

### Når en session starter
1. Kør `git pull` og læs de nyeste poster i `docs/WORKLOG.md` og `git log -10`. Fortæl mig kort, hvad min makker har lavet siden sidst, og om noget påvirker min opgave (fx skemaændringer eller nye miljøvariabler).
2. Spørg, hvilken Jira-ticket vi arbejder på, hvis jeg ikke har sagt det. Arbejd på én ticket ad gangen.
3. Brug en branch pr. ticket, fx `TAB-12-join-via-qr`.

### Før hver commit og push
1. Kør `npm run lint` og `npm run build`. Ret fejl, før du går videre.
2. Skriv en ny post øverst i `docs/WORKLOG.md` med skabelonen i filen. Navnet tager du fra `git config user.name`.
3. Sæt kun status til **Færdig**, hvis alle ticketens acceptkriterier er opfyldt. Skriv for hvert kriterie, om det er opfyldt. Kender du ikke kriterierne, så spørg mig.
4. Commit-beskeden starter med ticket-nøglen, fx `TAB-12: join quiz by scanning table QR`. Worklog-posten kommer med i samme commit.
5. Vis mig commit-beskeden og worklog-posten, før du committer og pusher.
6. Brug aldrig `--force`. Bliver et push afvist, så kør `git pull --rebase`. Ved konflikt i `WORKLOG.md` beholdes begges poster.
7. Ændr ikke status i Jira selv. Sig til mig, hvilken status ticketen bør have.
8. Skriv aldrig `Co-Authored-By: Claude`, "Generated with Claude Code" eller lignende i commit-beskeder, pull requests eller andre tekster, der havner i repoet eller på GitHub. Claude må ikke stå som medforfatter eller contributor.

### Fordeling: hvem ejer hvad
Vi har delt opgaven efter brugerrolle (aftalt i december 2026), så vi ikke venter på hinanden eller arbejder i de samme filer. Du kan se, hvem du koder for, med `git config user.name`.

- **Enes, quizmasterens side:** TAB-8, TAB-9, TAB-10, TAB-11, TAB-14 (med TAB-46), TAB-15 (med storskærmen, TAB-48), TAB-19 og TAB-21.
- **Abdul, holdenes side og platformen:** TAB-6, TAB-7, TAB-12, TAB-13, TAB-16, TAB-17, TAB-18, TAB-20, TAB-62, TAB-68, TAB-69, TAB-79 og TAB-47 (holdene ser nyt spørgsmål).

Filer:
- **Enes':** `src/app/(staff)/quizzes/**`, `src/app/(staff)/quiz-nights/**`, `src/app/screen/**`, `src/app/api/events/**`, `src/lib/db/quizzes.ts`, `src/lib/db/quiz-nights.ts`, `src/lib/db/standings.ts` (læser kun fra `team` og `answer`), `src/lib/quiz/**`, `src/lib/ai/**`, `src/lib/realtime/**`, `scripts/ai-test/**` og `docs/ai-test/**`. Tabellerne `quiz`, `question`, `answer_option` og `quiz_night`.
- **Abduls:** `src/lib/auth/**`, `src/lib/mail/**`, `src/lib/designs.ts`, `src/lib/qr.ts`, `src/components/**`, `src/lib/db/staff.ts`, `src/lib/db/tables.ts`, `src/lib/db/venue.ts` og hans filer til hold og svar. `src/app/(staff)/` login, signup, activate, resend, settings, tables og overview. `src/app/play/**`, holdenes egne route handlers i `src/app/api/` (uden for `events/`), `Dockerfile`, `.github/` og `compose.yaml`. Tabellerne `venue`, `staff_user`, `session`, `email_verification_token`, `table`, `team` og `answer`.
- **Delte:** `src/lib/db/schema.ts` (tilføj kun dine egne tabeller), `drizzle/`, `docs/WORKLOG.md`, `docs/ARKITEKTUR.md`, `CLAUDE.md` og `package.json`.

Brug gerne din makkers funktioner og komponenter, men ret ikke i hans filer. Har du brug for en ændring dér, så stop og spørg mig, eller skriv det under "Til makker" i worklog.

### Hvor vores dele mødes
- **`quiz_night` (Enes):** `findActiveQuizNight(venueId)` finder quizaftenen, når et bord scanner. `getQuizNightForTeams(quizNightId)` giver holdets telefon det aktuelle spørgsmål uden det rigtige svar. `quizNightId` skal komme fra holdet, som er fundet med cookien, og aldrig fra klienten.
- **Realtid (Enes, `src/lib/realtime`):** Kald `publish(quizNightId)` fra `src/lib/realtime/channels.ts`, når et hold kommer ind, og når et svar er gemt. Sæt `<LiveRefresh quizNightId={...} />` fra `src/lib/realtime/live-refresh.tsx` på en side, så den følger med i realtid.
- **`answer_option` (Enes):** har en unik nøgle på (`id`, `question_id`) til den sammensatte fremmednøgle fra `answer`.
- **`team` og `answer` (Abdul):** Enes' sider læser fra dem, hvem der har svaret, og stillingen.
- **Navn og logo (TAB-55):** Abdul laver en komponent, og Enes sætter den på storskærmen.

### Migrationer
Drizzle nummererer migrationerne fortløbende, så to migrationer, der er lavet på hver sin branch, støder sammen.
1. Kør `git fetch`, og merge `origin/main` ind i din branch lige før `npm run db:generate`.
2. Ret aldrig en migration i hånden.
3. Støder to migrationer alligevel sammen, så slet din, merge `main`, og generer den igen.
4. Merge skemaændringer hurtigt, så din makker ikke bygger videre på et gammelt skema.

## Jira (projekt TAB)
| Krav | Ticket | Historie | Prioritet |
|---|---|---|---|
| K1 | TAB-6 | Sted opretter selv en konto | Must |
| K2 | TAB-7 | Sted opretter borde og printer QR-koder | Must |
| K3 | TAB-8 | Quizmaster laver sin egen quiz | Must |
| K4 | TAB-9 | Quizmaster får et AI-udkast | Must |
| K5 | TAB-10 | Quizmaster godkender AI-spørgsmål før start | Must |
| K6 | TAB-11 | Afvis AI-svar i forkert format | Must |
| K7 | TAB-12 | Hold deltager ved at scanne QR-koden | Must |
| K8 | TAB-13 | Ét svar pr. hold pr. spørgsmål | Must |
| K9 | TAB-14 | Quizmaster styrer quizzen | Must |
| K10 | TAB-15 | Alle følger quizzen i realtid | Must |
| K13 | TAB-16 | Holdet vælger et holdnavn | Must |
| K14 | TAB-17 | Hold kommer tilbage efter mistet forbindelse | Must |
| K11 | TAB-18 | Stedets navn og logo vises | Should |
| K12 | TAB-19 | Quizmaster beder AI rette i udkastet | Should |
| K15 | TAB-20 | Flere quizmastere på samme konto | Could |
| K16 | TAB-21 | Quiz delt op i runder med tema | Could |

Lav Must-kravene først. K17 (fritekst, billed- og musikrunder, ligaer, kæder, betaling) laves ikke.

Ikke-funktionelle krav: N1 virker i browseren på en almindelig smartphone · N2 AI-nøglen kun på serveren · N3 ingen personoplysninger fra holdene · N4 et sted ser kun sine egne data · N5 kun indloggede kan oprette og styre quizzer · N6 et svar vises hos quizmasteren inden for ét sekund.
