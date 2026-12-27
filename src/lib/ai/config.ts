// The only place that reads the AI settings and keys from the environment.
// None of them may have the NEXT_PUBLIC_ prefix, so they never reach the browser (N2).
// Gemini's free tier may not be used in an app for users in the EEA, so it is only
// for the model test and must never be AI_PROVIDER in production.
import { AI_PROVIDERS, type AiProvider } from "./types";

const KEY_NAMES: Record<AiProvider, string> = {
  groq: "GROQ_API_KEY",
  gemini: "GEMINI_API_KEY",
  cohere: "COHERE_API_KEY",
};

export function getConfiguredModel(): { provider: AiProvider; model: string } | undefined {
  const provider = process.env.AI_PROVIDER;
  const model = process.env.AI_MODEL;
  if (!isAiProvider(provider) || !model) return undefined;
  return { provider, model };
}

export function getApiKey(provider: AiProvider): string | undefined {
  return process.env[KEY_NAMES[provider]] || undefined;
}

function isAiProvider(value: string | undefined): value is AiProvider {
  return AI_PROVIDERS.some((provider) => provider === value);
}
