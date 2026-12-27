// Shared by run-test.ts and make-sheets.ts. Run both from the project folder.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { AiProvider, TokenCounts } from "@/lib/ai/types";
import type { QuestionInput } from "@/lib/quiz/validate-question";

export const MODELS: { letter: string; provider: AiProvider; id: string }[] = [
  { letter: "A", provider: "gemini", id: "gemini-3.5-flash-lite" },
  { letter: "B", provider: "groq", id: "openai/gpt-oss-120b" },
  { letter: "C", provider: "cohere", id: "command-a-plus-05-2026" },
];

export const ROUNDS = 3;

export const RESULTS_PATH = path.join(process.cwd(), "docs", "ai-test", "results.json");
// Ignored by git (prompts/.gitignore), so the quiz ids stay blind until we have scored
export const KEY_PATH = path.join(process.cwd(), "prompts", "ai-test-noegle.json");

export type ErrorType = "ingen" | "kvote" | "timeout" | "udbyderfejl" | "format";

export type TestCall = {
  round: number;
  promptId: string;
  // 1-3: when the model was called among the three for this prompt and round
  orderInPrompt: number;
  model: { letter: string; provider: AiProvider; id: string };
  startedAt: string;
  durationMs: number;
  httpStatus: number | null;
  errorType: ErrorType;
  // The format error when errorType is "format", otherwise the provider's error
  errorMessage: string | null;
  // HTTP 429 answers for this call, also from earlier runs of the script
  quotaErrors: number;
  tokens: TokenCounts;
  finishReason: string | null;
  settings: unknown;
  requestedCount: number;
  title: string | null;
  questionCount: number | null;
  questions: QuestionInput[] | null;
  raw: string | null;
};

export type ResultsFile = {
  createdAt: string;
  updatedAt: string;
  testSettings: unknown;
  // Every HTTP 429 during the whole test, also from earlier runs of the script
  quotaErrorsTotal: number;
  calls: TestCall[];
};

export function readResults(): ResultsFile | undefined {
  if (!existsSync(RESULTS_PATH)) return undefined;
  return JSON.parse(readFileSync(RESULTS_PATH, "utf8")) as ResultsFile;
}

// Writes to a temporary file first, so a stop in the middle never leaves half a file
export function writeJson(filePath: string, data: unknown) {
  const temporary = `${filePath}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  renameSync(temporary, filePath);
}

export function callKey(call: { round: number; promptId: string; model: { letter: string } }) {
  return `${call.round}-${call.promptId}-${call.model.letter}`;
}
