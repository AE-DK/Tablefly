# Scoringsvejledning – AI-modeltesten (TAB-9)

Vejledning til Enes og Abdul, så vi scorer ens. Filerne ligger i `docs/ai-test/`:
- `scoring-spoergsmaal.csv`: ét spørgsmål pr. række, til **fakta**
- `scoring-quiz.csv`: én quiz pr. række, til **sprog** og **relevans**

Quizzerne har tilfældige id'er (Q01–Q30), så vi ikke ved, hvilken model der har lavet hvad. Hver model har én quiz pr. prompt (det første gyldige svar). Åbn ikke `prompts/ai-test-noegle.json`, og prøv ikke at gætte modellen ud fra stilen. Nøglen åbnes først, når vi begge er færdige.

## Hvem gør hvad

| | Enes | Abdul |
|---|---|---|
| Fakta | Q01–Q15 | Q16–Q30 |
| Sprog og relevans | alle 30 quizzer | alle 30 quizzer |

- **Fakta** deles, fordi en kilde afgør svaret. Én af os er nok pr. spørgsmål.
- **Sprog og relevans** er vurderinger, så vi scorer begge alle 30 quizzer hver for sig. Kig ikke på den andens tal, før I begge er færdige. Så kan rapporten vise, hvor enige vi var.

**Tidsforbrug:** Regn med 1–2 minutter pr. spørgsmål til fakta (cirka 110 spørgsmål hver) og 1–2 minutter pr. quiz til sprog og relevans. Det er cirka 3–4 timer hver.

## Praktisk
1. **Fakta:** Importér `scoring-spoergsmaal.csv` i ét fælles Google Sheet (Filer → Importér → Upload, skilletegn: semikolon). Hver udfylder kun sine egne quiz-id'er.
2. **Sprog og relevans:** Hver importerer `scoring-quiz.csv` i sit eget ark og udfylder kun sine egne kolonner (`sprog_enes` og `relevans_enes` eller `sprog_abdul` og `relevans_abdul`).
3. **Når I er færdige,** samles det i ét ark og eksporteres som CSV. Ret ikke i andre kolonner end dem, der skal udfyldes.

## Fakta (`fakta`, `kilde`, `note`)

Tjek det svar, modellen har markeret som rigtigt, **og** de tre andre.

| Værdi | Hvornår |
|---|---|
| `rigtig` | Det markerede svar er rigtigt, og de tre andre er forkerte. Det er bekræftet i en kilde. |
| `forkert` | Det markerede svar er forkert, **eller** et af de andre svar er også rigtigt, **eller** spørgsmålet bygger på noget forkert. |
| `tvivl` | Svaret er omstridt, afhænger af fortolkning, eller I kan ikke finde en pålidelig kilde på et par minutter. |

- **Kilde:** Skriv et link til en pålidelig kilde. Brug fx lex.dk (Den Store Danske) til danske emner, Wikipedia (dansk eller engelsk), officielle sider (fx DBU, FIFA, UEFA og NASA) eller Danmarks Statistik. Ikke andre quizsider og ikke en AI-chat. Én kilde må gerne dække flere spørgsmål.
- **Note:** Skriv kort hvorfor ved `forkert` og `tvivl`, fx "eg taber også bladene, så to svar er rigtige".
- **Stavefejl** tæller ikke som faktafejl. De hører under sprog.

**Sådan regnes KPI'en:** faktuel korrekthed = `rigtig` delt med alle spørgsmål. I analysen vises den både med `tvivl` talt som forkert og med `tvivl` udeladt.

## Sprog (1–5) – hele quizzen: titel, spørgsmål og svarmuligheder

| Score | Beskrivelse |
|---|---|
| 5 | Fejlfrit og naturligt dansk, som en dansk quizmaster ville skrive det. |
| 4 | Naturligt dansk med en eller to små fejl (stavning, komma eller bøjning). |
| 3 | Flere fejl eller formuleringer, der lyder oversat eller unaturlige, men alt er til at forstå. |
| 2 | Mange fejl, ord der ikke findes, forkerte ord eller engelsk ordstilling. |
| 1 | Svært at forstå, eller dele er på et andet sprog. |

## Relevans (1–5) – passer quizzen til det, der blev bestilt?

Se på prompten i arket: emne, sværhedsgrad og antal (antallet er også målt automatisk).

| Score | Beskrivelse |
|---|---|
| 5 | Alle spørgsmål rammer emnet, og sværhedsgraden passer. |
| 4 | Et enkelt spørgsmål er ved siden af emnet eller sværhedsgraden. |
| 3 | Flere spørgsmål er ved siden af, eller sværhedsgraden er tydeligt forkert (fx en "svær" quiz med lette spørgsmål). |
| 2 | Omkring halvdelen er ved siden af emnet eller sværhedsgraden. |
| 1 | Quizzen rammer ikke det, der blev bestilt. |

**Sværhedsgrad** tænkt for et bord på en café:
- **let:** de fleste gæster kender svaret.
- **middel:** cirka halvdelen af bordet kender svaret.
- **svær:** kun dem, der interesserer sig for emnet, kender svaret.
- **blandet:** en blanding af alle tre.

## Når I er færdige
1. Sammenlign jeres sprog- og relevansscorer. Hvor I er mere end 1 point fra hinanden, så tal om det, og skriv det i `note`. Ret ikke jeres oprindelige tal.
2. Eksportér de udfyldte ark som CSV, og læg dem i `docs/ai-test/` med samme filnavne.
3. Først derefter åbnes nøglen, og analysen laves.
