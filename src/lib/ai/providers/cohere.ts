// Cohere Chat API v2.
// Docs (read 27 December 2026): docs.cohere.com/docs/structured-outputs,
// /docs/reasoning and /reference/chat
import { MAX_OUTPUT_TOKENS, QUIZ_JSON_SCHEMA, SYSTEM_PROMPT } from "../quiz-prompt";
import type { ProviderAdapter } from "../types";

type CohereResponse = {
  finish_reason?: string;
  message?: { content?: { type?: string; text?: string }[] };
  usage?: {
    tokens?: { input_tokens?: number; output_tokens?: number };
    billed_units?: { input_tokens?: number; output_tokens?: number };
  };
};

export const cohere: ProviderAdapter = {
  buildRequest(model, apiKey, messages) {
    return {
      url: "https://api.cohere.com/v2/chat",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: {
        model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        response_format: { type: "json_object", json_schema: QUIZ_JSON_SCHEMA },
        // Command A+ rejects thinking "disabled" (HTTP 400 in our test on 27 December
        // 2026), so thinking gets a ceiling instead. 500 is the value in Cohere's docs.
        thinking: { type: "enabled", token_budget: 500 },
        max_tokens: MAX_OUTPUT_TOKENS,
      },
    };
  },

  readReply(json) {
    const response = json as CohereResponse;
    // The content can also hold thinking blocks, so only text blocks are used
    const text = (response.message?.content ?? [])
      .filter((block) => block.type === "text" && typeof block.text === "string")
      .map((block) => block.text)
      .join("");
    const tokens = response.usage?.tokens ?? response.usage?.billed_units;
    return {
      text: text === "" ? null : text,
      finishReason: response.finish_reason ?? null,
      tokens: {
        input: tokens?.input_tokens ?? null,
        output: tokens?.output_tokens ?? null,
        thinking: null,
      },
    };
  },
};
