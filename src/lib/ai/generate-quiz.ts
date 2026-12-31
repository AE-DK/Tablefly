// The one function the rest of the app uses to get a quiz draft from AI. The provider
// and model come from AI_PROVIDER and AI_MODEL, so changing provider needs no code
// change. Server only: it reads the API keys.
import { getApiKey, getConfiguredModel } from "./config";
import { parseQuizResponse } from "./parse-quiz";
import { cohere } from "./providers/cohere";
import { gemini } from "./providers/gemini";
import { groq } from "./providers/groq";
import { QUIZ_JSON_SCHEMA, TIMEOUT_MS } from "./quiz-prompt";
import type {
  AiCallMeta,
  AiErrorType,
  AiProvider,
  ChatMessage,
  GenerateQuizResult,
  ProviderAdapter,
} from "./types";

const ADAPTERS: Record<AiProvider, ProviderAdapter> = { groq, gemini, cohere };

// Parts of the request body that are not settings, replaced by a label in meta.settings
const NOT_SETTINGS: Record<string, string> = {
  messages: "(SYSTEM_PROMPT og samtalen)",
  contents: "(samtalen)",
  systemInstruction: "(SYSTEM_PROMPT)",
};

// Makes one call and never retries, not even after HTTP 429: the caller decides
// whether to wait. `options` picks another provider: the model test and the fallback use it.
export async function generateQuiz(
  messages: ChatMessage[],
  options?: { provider: AiProvider; model: string },
): Promise<GenerateQuizResult> {
  const choice = options ?? getConfiguredModel();
  if (!choice) throw new Error("AI is not configured: set AI_PROVIDER and AI_MODEL");
  const { provider, model } = choice;
  const apiKey = getApiKey(provider);
  if (!apiKey) throw new Error(`AI is not configured: the API key for ${provider} is missing`);

  const adapter = ADAPTERS[provider];
  const request = adapter.buildRequest(model, apiKey, messages);
  const meta: AiCallMeta = {
    provider,
    model,
    durationMs: 0,
    httpStatus: null,
    tokens: { input: null, output: null, thinking: null },
    finishReason: null,
    settings: describeSettings(request.body),
  };
  // Error texts from a provider are stored, so make sure the key can never be in them
  const hideKey = (text: string) => text.replaceAll(apiKey, "[nøgle]");

  const started = performance.now();
  let response: Response;
  let bodyText: string;
  try {
    response = await fetch(request.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...request.headers },
      body: JSON.stringify(request.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    bodyText = await response.text();
  } catch (error) {
    meta.durationMs = Math.round(performance.now() - started);
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return failure(meta, "timeout", `Intet svar inden for ${TIMEOUT_MS / 1000} sekunder.`);
    }
    const message = error instanceof Error ? error.message : String(error);
    return failure(meta, "provider", hideKey(`Kaldet fejlede: ${message}`));
  }
  meta.durationMs = Math.round(performance.now() - started);
  meta.httpStatus = response.status;
  const json = tryParseJson(bodyText);

  if (response.status === 429) {
    const retryAfter =
      readRetryAfter(response.headers) ?? adapter.retryAfterFromError?.(json) ?? null;
    return failure(meta, "quota", `HTTP 429: ${hideKey(shorten(bodyText, 300))}`, {
      raw: hideKey(shorten(bodyText, 2000)),
      retryAfterSeconds: retryAfter,
    });
  }
  if (!response.ok || json === undefined) {
    return failure(meta, "provider", `HTTP ${response.status}: ${hideKey(shorten(bodyText, 300))}`, {
      raw: hideKey(shorten(bodyText, 2000)),
    });
  }

  const reply = adapter.readReply(json);
  meta.tokens = reply.tokens;
  meta.finishReason = reply.finishReason;
  if (reply.text === null) {
    return failure(meta, "format", `Modellen gav intet svar (finishReason: ${reply.finishReason}).`);
  }

  const parsed = parseQuizResponse(reply.text);
  if (!parsed.ok) return failure(meta, "format", parsed.error, { raw: reply.text });
  return { ok: true, title: parsed.title, questions: parsed.questions, raw: reply.text, meta };
}

function failure(
  meta: AiCallMeta,
  error: AiErrorType,
  message: string,
  extra: { raw?: string; retryAfterSeconds?: number | null } = {},
): GenerateQuizResult {
  return {
    ok: false,
    error,
    message,
    raw: extra.raw ?? null,
    retryAfterSeconds: extra.retryAfterSeconds ?? null,
    meta,
  };
}

function describeSettings(body: Record<string, unknown>): unknown {
  return JSON.parse(
    JSON.stringify(body, (key, value: unknown) => {
      if (Object.hasOwn(NOT_SETTINGS, key)) return NOT_SETTINGS[key];
      if (value === QUIZ_JSON_SCHEMA) return "(QUIZ_JSON_SCHEMA)";
      return value;
    }),
  );
}

// retry-after is given in seconds (Groq). The HTTP date form is not used by our providers.
function readRetryAfter(headers: Headers): number | null {
  const seconds = Number.parseFloat(headers.get("retry-after") ?? "");
  return Number.isFinite(seconds) ? seconds : null;
}

function tryParseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function shorten(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
