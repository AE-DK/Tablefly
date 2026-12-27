import type { QuestionInput } from "@/lib/quiz/validate-question";

export const AI_PROVIDERS = ["groq", "gemini", "cohere"] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

// The conversation with the quizmaster. The system prompt is added by generateQuiz,
// so callers only send what the quizmaster wrote and what the AI answered before.
export type ChatMessage = { role: "user" | "assistant"; content: string };

export type TokenCounts = {
  input: number | null;
  output: number | null;
  // null when the provider does not report thinking tokens
  thinking: number | null;
};

export type AiCallMeta = {
  provider: AiProvider;
  model: string;
  durationMs: number;
  httpStatus: number | null;
  tokens: TokenCounts;
  finishReason: string | null;
  // Exactly what was sent, without the key, the conversation and the schema
  settings: unknown;
};

export type AiErrorType = "quota" | "timeout" | "provider" | "format";

export type GenerateQuizResult =
  | {
      ok: true;
      title: string;
      questions: QuestionInput[];
      raw: string;
      meta: AiCallMeta;
    }
  | {
      ok: false;
      error: AiErrorType;
      message: string;
      raw: string | null;
      retryAfterSeconds: number | null;
      meta: AiCallMeta;
    };

// What an adapter builds for one call. Only the adapter knows the provider's format.
export type ProviderRequest = {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
};

// What an adapter reads out of a successful (HTTP 2xx) answer
export type ProviderReply = {
  text: string | null;
  finishReason: string | null;
  tokens: TokenCounts;
};

export type ProviderAdapter = {
  buildRequest(model: string, apiKey: string, messages: ChatMessage[]): ProviderRequest;
  readReply(json: unknown): ProviderReply;
  // Seconds to wait after HTTP 429, read from the error body. The retry-after
  // header is read by generateQuiz for every provider.
  retryAfterFromError?(json: unknown): number | null;
};
