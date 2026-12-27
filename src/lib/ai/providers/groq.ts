// Groq, OpenAI-compatible chat completions.
// Docs (read 27 December 2026): console.groq.com/docs/structured-outputs and /docs/reasoning
import { MAX_OUTPUT_TOKENS, QUIZ_JSON_SCHEMA, SYSTEM_PROMPT } from "../quiz-prompt";
import type { ProviderAdapter } from "../types";

type GroqResponse = {
  choices?: { message?: { content?: string | null }; finish_reason?: string }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    completion_tokens_details?: { reasoning_tokens?: number };
  };
};

export const groq: ProviderAdapter = {
  buildRequest(model, apiKey, messages) {
    return {
      url: "https://api.groq.com/openai/v1/chat/completions",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: {
        model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        response_format: {
          type: "json_schema",
          json_schema: { name: "quiz", strict: true, schema: QUIZ_JSON_SCHEMA },
        },
        reasoning_effort: "low",
        // The model still reasons; we just do not need the reasoning text back
        include_reasoning: false,
        max_completion_tokens: MAX_OUTPUT_TOKENS,
      },
    };
  },

  readReply(json) {
    const response = json as GroqResponse;
    const choice = response.choices?.[0];
    return {
      text: choice?.message?.content ?? null,
      finishReason: choice?.finish_reason ?? null,
      tokens: {
        input: response.usage?.prompt_tokens ?? null,
        output: response.usage?.completion_tokens ?? null,
        thinking: response.usage?.completion_tokens_details?.reasoning_tokens ?? null,
      },
    };
  },
};
