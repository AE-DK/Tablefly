// The only place that reads the AI settings and keys from the environment.
// None of them may have the NEXT_PUBLIC_ prefix, so they never reach the browser (N2).
// Google's terms only allow paid Gemini in an app for users in the EEA, so running
// with AI_PROVIDER=gemini for real needs a paid key (ARKITEKTUR decision 32).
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

// The reserve that generateQuizWithFallback uses when the first provider fails
export function getFallbackModel(): { provider: AiProvider; model: string } | undefined {
  const provider = process.env.AI_FALLBACK_PROVIDER;
  const model = process.env.AI_FALLBACK_MODEL;
  if (!isAiProvider(provider) || !model) return undefined;
  return { provider, model };
}

export function getApiKey(provider: AiProvider): string | undefined {
  return process.env[KEY_NAMES[provider]] || undefined;
}

function isAiProvider(value: string | undefined): value is AiProvider {
  return AI_PROVIDERS.some((provider) => provider === value);
}
