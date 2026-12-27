// The same system prompt, schema and limits for every provider, so the model test
// compares the models and not our settings.

export const MAX_OUTPUT_TOKENS = 6000;
export const TIMEOUT_MS = 60_000;

export const SYSTEM_PROMPT = `Du skriver quizspørgsmål til en pubquiz på en dansk café eller bar. Quizmasteren beskriver i fritekst, hvilken quiz der skal laves. Skriv alt på dansk: titel, spørgsmål og svarmuligheder.

Regler:
1. Lav præcis det antal spørgsmål, quizmasteren beder om. Står der intet antal, så lav 10. Lav aldrig mere end 20.
2. Hvert spørgsmål har fire svarmuligheder, og præcis én af dem er rigtig. De fire svarmuligheder skal være forskellige.
3. Et spørgsmål må højst være 200 tegn langt, og en svarmulighed højst 100 tegn.
4. Ram det emne og den sværhedsgrad, quizmasteren beder om.
5. Brug kun fakta, der er veletablerede og kan tjekkes. Undgå spørgsmål, hvis svar ændrer sig over tid (fx "hvem er den nuværende …"), og spørgsmål, hvor svaret er omstridt.
6. Ingen tvetydige spørgsmål og ingen fælder. De tre forkerte svar skal være troværdige, men forkerte for den, der kender svaret.
7. Variér, hvor det rigtige svar står, så det ikke altid er på samme plads.
8. Giv quizzen en kort titel på højst 80 tegn.

Svar kun med JSON efter dette skema og intet andet:
{"title": "...", "questions": [{"text": "...", "options": ["...", "...", "...", "..."], "correctIndex": 0}]}
correctIndex er pladsen for det rigtige svar i options, fra 0 til 3.`;

// Kept simple, because the providers support different parts of JSON Schema
// (Cohere has no minItems, maxItems, minimum or maximum). Counts and lengths are
// checked in parseQuizResponse. correctIndex instead of isCorrect on each option
// means the model cannot mark two answers as correct.
export const QUIZ_JSON_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          correctIndex: { type: "integer" },
        },
        required: ["text", "options", "correctIndex"],
        additionalProperties: false,
      },
    },
  },
  required: ["title", "questions"],
  additionalProperties: false,
};
