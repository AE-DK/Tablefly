// The quizmaster's choices on the AI page (TAB-31) and the message they become.
import type { ChatMessage } from "./types";

export const DIFFICULTIES = {
  easy: "let",
  medium: "middel",
  hard: "svær",
  mixed: "blandet",
} as const;
export type Difficulty = keyof typeof DIFFICULTIES;

export type QuizRequest = { topic: string; count: number; difficulty: Difficulty };

export type QuizRequestErrors = { topic?: string; count?: string; difficulty?: string };

const MIN_TOPIC = 2;
const MAX_TOPIC = 100;
const MAX_COUNT = 20;

// Takes the raw form values, so the action can send them back on an error
export function validateQuizRequest(input: {
  topic: string;
  count: string;
  difficulty: string;
}): { ok: true; request: QuizRequest } | { ok: false; errors: QuizRequestErrors } {
  const topic = input.topic.trim();
  // Only digits, so "8.5", "1e1" and "" are not read as numbers
  const count = /^\d+$/.test(input.count.trim()) ? Number(input.count) : NaN;
  const errors: QuizRequestErrors = {};

  if (topic.length < MIN_TOPIC || topic.length > MAX_TOPIC) {
    errors.topic = "Skriv et emne på 2-100 tegn.";
  }
  if (!(count >= 1 && count <= MAX_COUNT)) {
    errors.count = "Vælg et antal fra 1 til 20.";
  }
  if (!isDifficulty(input.difficulty)) {
    errors.difficulty = "Vælg en sværhedsgrad.";
  }
  if (errors.topic || errors.count || !isDifficulty(input.difficulty)) {
    return { ok: false, errors };
  }
  return { ok: true, request: { topic, count, difficulty: input.difficulty } };
}

// The first message to generateQuiz. The rules (Danish, four options and so on) are in
// the system prompt, so this only says what the quizmaster chose.
export function buildQuizMessages(request: QuizRequest): ChatMessage[] {
  const difficulty =
    request.difficulty === "mixed"
      ? "blandet, med både lette, middelsvære og svære spørgsmål"
      : DIFFICULTIES[request.difficulty];
  return [
    {
      role: "user",
      content: `Lav en quiz med ${request.count} spørgsmål om ${request.topic}. Sværhedsgrad: ${difficulty}.`,
    },
  ];
}

function isDifficulty(value: string): value is Difficulty {
  return Object.hasOwn(DIFFICULTIES, value);
}
