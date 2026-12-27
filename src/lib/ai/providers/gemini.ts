// Google Gemini API, generateContent. Only for the model test: the free tier may not
// be used in an app for users in the EEA.
// Docs (read 27 December 2026): ai.google.dev/gemini-api/docs/structured-output,
// /docs/thinking and ai.google.dev/api/generate-content
import { MAX_OUTPUT_TOKENS, QUIZ_JSON_SCHEMA, SYSTEM_PROMPT } from "../quiz-prompt";
import type { ProviderAdapter } from "../types";

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: string; thought?: boolean }[] };
    finishReason?: string;
  }[];
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
};

type GeminiError = {
  error?: { details?: { "@type"?: string; retryDelay?: string }[] };
};

export const gemini: ProviderAdapter = {
  buildRequest(model, apiKey, messages) {
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      // The key goes in a header and not in the URL, so it does not end up in logs
      headers: { "x-goog-api-key": apiKey },
      body: {
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content }],
        })),
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: QUIZ_JSON_SCHEMA,
          thinkingConfig: { thinkingLevel: "MINIMAL" },
          maxOutputTokens: MAX_OUTPUT_TOKENS,
        },
      },
    };
  },

  readReply(json) {
    const response = json as GeminiResponse;
    const candidate = response.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    const text = parts
      .filter((part) => !part.thought && typeof part.text === "string")
      .map((part) => part.text)
      .join("");
    return {
      text: text === "" ? null : text,
      finishReason: candidate?.finishReason ?? null,
      tokens: {
        input: response.usageMetadata?.promptTokenCount ?? null,
        output: response.usageMetadata?.candidatesTokenCount ?? null,
        thinking: response.usageMetadata?.thoughtsTokenCount ?? null,
      },
    };
  },

  // Gemini has no retry-after header, but may say how long to wait in the error body
  retryAfterFromError(json) {
    const details = (json as GeminiError).error?.details ?? [];
    const retryInfo = details.find((detail) => detail["@type"]?.endsWith("RetryInfo"));
    const seconds = Number.parseFloat(retryInfo?.retryDelay ?? "");
    return Number.isFinite(seconds) ? seconds : null;
  },
};
