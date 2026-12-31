// What the AI page uses: the configured provider first, and the reserve once if the
// provider was busy or failed. generateQuiz itself is unchanged, so the model test
// still measures one provider at a time. Server only: it reads the API keys (N2).
import { getApiKey, getConfiguredModel, getFallbackModel } from "./config";
import { generateQuiz } from "./generate-quiz";
import type { AiErrorType, ChatMessage, GenerateQuizResult } from "./types";

export type QuizWithFallbackResult =
  | (GenerateQuizResult & { usedFallback: boolean })
  | { ok: false; error: "not-configured" };

// The reserve is used only when the provider was busy (quota) or failed (provider).
// Not on the other two errors:
// - "format": the AI did answer, so the quizmaster can simply try again
// - "timeout": the first call has already taken 60 seconds. Cloudflare cuts a request
//   off after about 100 seconds (the same reason as the heartbeat in TAB-15), so a
//   second call could end in a Cloudflare error instead of our message.
const USE_FALLBACK_ON: AiErrorType[] = ["quota", "provider"];

export async function generateQuizWithFallback(
  messages: ChatMessage[],
): Promise<QuizWithFallbackResult> {
  const primary = getConfiguredModel();
  if (!primary || !getApiKey(primary.provider)) {
    console.error("AI is not configured: set AI_PROVIDER, AI_MODEL and its API key");
    return { ok: false, error: "not-configured" };
  }

  const first = await generateQuiz(messages, primary);
  logCall("primary", first);
  if (first.ok || !USE_FALLBACK_ON.includes(first.error)) {
    return { ...first, usedFallback: false };
  }

  const fallback = getFallbackModel();
  if (!fallback || !getApiKey(fallback.provider)) {
    console.error("AI fallback is not configured, so the error is shown to the user");
    return { ...first, usedFallback: false };
  }

  const second = await generateQuiz(messages, fallback);
  logCall("fallback", second);
  return { ...second, usedFallback: true };
}

// One line per call. Never the key (generateQuiz removes it from messages) and never
// the raw answer, which can be long.
function logCall(role: "primary" | "fallback", result: GenerateQuizResult) {
  const { provider, model, httpStatus, durationMs } = result.meta;
  const who = `AI ${role} ${provider}/${model}`;
  if (result.ok) {
    console.info(`${who}: ok, ${result.questions.length} questions, ${durationMs} ms`);
  } else {
    console.error(
      `${who}: ${result.error} (HTTP ${httpStatus ?? "-"}, ${durationMs} ms): ${result.message}`,
    );
  }
}
