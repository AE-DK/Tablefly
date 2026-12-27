// Decides whether an AI answer has a valid format (TAB-11). Valid means: it is JSON,
// it matches QUIZ_JSON_SCHEMA, it has 1-20 questions, and every question passes
// validateQuestion. There are no extra rules for AI questions (ARKITEKTUR decision 18),
// so lengths, four options and exactly one correct answer are checked only there.
import { validateQuestion, type QuestionInput } from "@/lib/quiz/validate-question";

const MAX_QUESTIONS = 20;

export type ParsedQuiz =
  | { ok: true; title: string; questions: QuestionInput[] }
  | { ok: false; error: string };

export function parseQuizResponse(raw: string): ParsedQuiz {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Svaret er ikke gyldig JSON." };
  }

  if (!hasExactKeys(data, ["title", "questions"])) {
    return { ok: false, error: "Svaret skal have præcis felterne title og questions." };
  }
  if (typeof data.title !== "string") {
    return { ok: false, error: "title skal være tekst." };
  }
  if (!Array.isArray(data.questions)) {
    return { ok: false, error: "questions skal være en liste." };
  }
  if (data.questions.length < 1 || data.questions.length > MAX_QUESTIONS) {
    return { ok: false, error: `Svaret skal have 1-${MAX_QUESTIONS} spørgsmål.` };
  }

  const questions: QuestionInput[] = [];
  for (const [index, item] of data.questions.entries()) {
    const result = toQuestion(item);
    if (!result.ok) return { ok: false, error: `Spørgsmål ${index + 1}: ${result.error}` };
    questions.push(result.question);
  }

  return { ok: true, title: data.title.trim(), questions };
}

function toQuestion(item: unknown) {
  if (!hasExactKeys(item, ["text", "options", "correctIndex"])) {
    return { ok: false as const, error: "Skal have præcis felterne text, options og correctIndex." };
  }
  const { text, options, correctIndex } = item;
  if (typeof text !== "string") {
    return { ok: false as const, error: "text skal være tekst." };
  }
  if (!Array.isArray(options) || !options.every((option) => typeof option === "string")) {
    return { ok: false as const, error: "options skal være en liste af tekster." };
  }
  if (typeof correctIndex !== "number" || !Number.isInteger(correctIndex)) {
    return { ok: false as const, error: "correctIndex skal være et heltal." };
  }

  // An index outside 0-3 gives no correct option, and validateQuestion rejects that
  return validateQuestion({
    text,
    options: options.map((option: string, i) => ({ text: option, isCorrect: i === correctIndex })),
  });
}

function hasExactKeys<K extends string>(
  value: unknown,
  keys: K[],
): value is Record<K, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((key) => actual.includes(key));
}
