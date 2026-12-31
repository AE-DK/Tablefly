const MAX_QUESTION_LENGTH = 200;
const MAX_OPTION_LENGTH = 100;
const OPTION_COUNT = 4;

export type QuestionInput = {
  text: string;
  options: { text: string; isCorrect: boolean }[];
};

export type ValidationResult =
  | { ok: true; question: QuestionInput }
  | { ok: false; error: string };

// The only place that decides what a valid question is. It takes a plain object
// and not FormData, so questions from the AI can go through the same check.
export function validateQuestion(input: QuestionInput): ValidationResult {
  const text = input.text.trim();
  const options = input.options.map((option) => ({
    text: option.text.trim(),
    isCorrect: option.isCorrect,
  }));

  if (!hasValidLength(text, MAX_QUESTION_LENGTH)) {
    return { ok: false, error: "Skriv et spørgsmål på 1-200 tegn." };
  }
  if (options.length !== OPTION_COUNT) {
    return { ok: false, error: "Et spørgsmål skal have fire svarmuligheder." };
  }
  if (!options.every((o) => hasValidLength(o.text, MAX_OPTION_LENGTH))) {
    return { ok: false, error: "Hver svarmulighed skal være på 1-100 tegn." };
  }
  if (!areDistinct(options.map((o) => o.text))) {
    return { ok: false, error: "Svarmulighederne skal være forskellige." };
  }
  if (options.filter((o) => o.isCorrect).length !== 1) {
    return { ok: false, error: "Vælg præcis ét rigtigt svar." };
  }

  return { ok: true, question: { text, options } };
}

// "Spanien" and " spa nien " count as the same answer. It is the same comparison as
// the count of equal options in the AI test (scripts/ai-test/make-sheets.ts), so the
// rule rejects exactly the questions the test counted.
function areDistinct(texts: string[]) {
  const normalized = texts.map((text) =>
    text.toLocaleLowerCase("da").replace(/\s+/g, ""),
  );
  return new Set(normalized).size === normalized.length;
}

function hasValidLength(text: string, max: number) {
  return text.length >= 1 && text.length <= max;
}
