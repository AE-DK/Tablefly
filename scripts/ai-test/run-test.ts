// The model test: 3 rounds x 10 prompts x 3 models = 90 calls.
// Run from the project folder:  npx tsx --env-file=.env.local scripts/ai-test/run-test.ts
// It saves after every call. Started again, it skips the calls that are already saved,
// except calls that ended as "kvote", which are tried again.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { getApiKey } from "@/lib/ai/config";
import { generateQuiz } from "@/lib/ai/generate-quiz";
import { MAX_OUTPUT_TOKENS, QUIZ_JSON_SCHEMA, SYSTEM_PROMPT, TIMEOUT_MS } from "@/lib/ai/quiz-prompt";
import type { AiErrorType, GenerateQuizResult } from "@/lib/ai/types";
import { TEST_PROMPTS, type TestPrompt } from "./prompts";
import {
  MODELS,
  RESULTS_PATH,
  ROUNDS,
  callKey,
  readResults,
  writeJson,
  type ErrorType,
  type ResultsFile,
  type TestCall,
} from "./shared";

const PAUSE_MS = 25_000;
const MAX_QUOTA_RETRIES = 2;
const DEFAULT_QUOTA_WAIT_SECONDS = 60;
const SEED = 20261227;

// Everything that must be the same in every call of the test. A restart with other
// settings would mix two tests in one file, so the script stops if they differ.
const TEST_SETTINGS = {
  models: MODELS,
  rounds: ROUNDS,
  prompts: TEST_PROMPTS,
  systemPrompt: SYSTEM_PROMPT,
  schema: QUIZ_JSON_SCHEMA,
  maxOutputTokens: MAX_OUTPUT_TOKENS,
  timeoutMs: TIMEOUT_MS,
  pauseMs: PAUSE_MS,
  maxQuotaRetries: MAX_QUOTA_RETRIES,
  defaultQuotaWaitSeconds: DEFAULT_QUOTA_WAIT_SECONDS,
  orderSeed: SEED,
  temperature: {
    gemini: "Ikke sendt. [MANGLER] Googles dokumentation angiver ingen standardværdi for gemini-3.5-flash-lite (søgt 27. december 2026). Google kalder temperature 'deprecated' for modellen.",
    groq: "Ikke sendt. Standard er 1 ifølge Groqs API-reference.",
    cohere: "Ikke sendt. Standard er 0,3 ifølge Coheres API-reference.",
  },
  thinking: {
    gemini: "thinkingLevel MINIMAL (laveste niveau og modellens standard)",
    groq: "reasoning_effort low (laveste niveau for gpt-oss)",
    cohere: "enabled med token_budget 500. Command A+ afviser 'disabled' (HTTP 400), så Cohere har et loft på 500 tænketokens, mens de andre kører på laveste niveau. Begrænsning ved testen.",
  },
};

const ERROR_NAMES: Record<AiErrorType, ErrorType> = {
  quota: "kvote",
  timeout: "timeout",
  provider: "udbyderfejl",
  format: "format",
};

async function main() {
  const missing = MODELS.filter((model) => !getApiKey(model.provider));
  if (missing.length > 0) {
    const names = missing.map((model) => `${model.provider.toUpperCase()}_API_KEY`).join(", ");
    console.error(`Mangler i .env.local: ${names}. Kør fra projektmappen med --env-file=.env.local.`);
    process.exit(1);
  }

  const results = loadOrCreateResults();
  const plan = buildPlan();
  const done = new Set(results.calls.filter((c) => c.errorType !== "kvote").map(callKey));
  const remaining = plan.filter((item) => !done.has(callKey(item)));

  console.log(`${plan.length - remaining.length} af ${plan.length} kald er allerede gemt. ${remaining.length} tilbage.`);
  console.log(`Pause på ${PAUSE_MS / 1000} s mellem kald. Stop med Ctrl+C, og start igen med samme kommando.\n`);

  for (const [index, item] of remaining.entries()) {
    if (index > 0) await sleep(PAUSE_MS);

    // A call that ended as "kvote" in an earlier run keeps its count of 429s
    const earlier = results.calls.find((c) => callKey(c) === callKey(item));
    const call = await runCall(item, earlier?.quotaErrors ?? 0, results);

    results.calls = results.calls.filter((c) => callKey(c) !== callKey(item));
    results.calls.push(call);
    results.updatedAt = new Date().toISOString();
    writeJson(RESULTS_PATH, results);

    const position = plan.length - remaining.length + index + 1;
    console.log(`[${position}/${plan.length}] ${describe(call)}`);
  }

  printSummary(results);
}

type PlanItem = {
  round: number;
  prompt: TestPrompt;
  promptId: string;
  orderInPrompt: number;
  model: (typeof MODELS)[number];
};

// Round 1 sends prompt 1 to A, B and C in random order, then prompt 2, and so on.
// The order comes from a fixed seed, so it is the same when the script is restarted.
function buildPlan(): PlanItem[] {
  const random = mulberry32(SEED);
  const plan: PlanItem[] = [];
  for (let round = 1; round <= ROUNDS; round++) {
    for (const prompt of TEST_PROMPTS) {
      shuffle([...MODELS], random).forEach((model, i) => {
        plan.push({ round, prompt, promptId: prompt.id, orderInPrompt: i + 1, model });
      });
    }
  }
  return plan;
}

async function runCall(item: PlanItem, earlierQuotaErrors: number, results: ResultsFile) {
  let quotaErrors = earlierQuotaErrors;
  let startedAt = new Date().toISOString();
  let result: GenerateQuizResult;

  for (let attempt = 0; ; attempt++) {
    startedAt = new Date().toISOString();
    result = await generateQuiz([{ role: "user", content: item.prompt.text }], {
      provider: item.model.provider,
      model: item.model.id,
    });
    if (result.ok || result.error !== "quota") break;

    quotaErrors++;
    results.quotaErrorsTotal++;
    if (attempt >= MAX_QUOTA_RETRIES) break;
    const wait = result.retryAfterSeconds ?? DEFAULT_QUOTA_WAIT_SECONDS;
    console.log(`  Kvotefejl (429) hos ${item.model.provider}. Venter ${wait} s og prøver igen.`);
    await sleep(wait * 1000);
  }

  const call: TestCall = {
    round: item.round,
    promptId: item.promptId,
    orderInPrompt: item.orderInPrompt,
    model: item.model,
    startedAt,
    durationMs: result.meta.durationMs,
    httpStatus: result.meta.httpStatus,
    errorType: result.ok ? "ingen" : ERROR_NAMES[result.error],
    errorMessage: result.ok ? null : result.message,
    quotaErrors,
    tokens: result.meta.tokens,
    finishReason: result.meta.finishReason,
    settings: result.meta.settings,
    requestedCount: item.prompt.count,
    title: result.ok ? result.title : null,
    questionCount: result.ok ? result.questions.length : null,
    questions: result.ok ? result.questions : null,
    raw: result.raw,
  };
  return call;
}

function loadOrCreateResults(): ResultsFile {
  const existing = readResults();
  if (existing) {
    if (JSON.stringify(existing.testSettings) !== JSON.stringify(TEST_SETTINGS)) {
      console.error(
        "results.json er lavet med andre indstillinger (prompt, skema, modeller eller pauser). " +
          "Flyt eller slet docs/ai-test/results.json, hvis testen skal starte forfra.",
      );
      process.exit(1);
    }
    return existing;
  }
  mkdirSync(path.dirname(RESULTS_PATH), { recursive: true });
  const now = new Date().toISOString();
  return { createdAt: now, updatedAt: now, testSettings: TEST_SETTINGS, quotaErrorsTotal: 0, calls: [] };
}

function describe(call: TestCall) {
  const where = `runde ${call.round} ${call.promptId} ${call.model.letter} (${call.model.provider})`;
  const outcome =
    call.errorType === "ingen"
      ? `gyldigt, ${call.questionCount} af ${call.requestedCount} spørgsmål`
      : `${call.errorType}: ${call.errorMessage}`;
  const quota = call.quotaErrors > 0 ? ` · ${call.quotaErrors} kvotefejl` : "";
  return `${where}: ${outcome} · ${call.durationMs} ms${quota}`;
}

function printSummary(results: ResultsFile) {
  console.log("\nFærdig. Fejltyper pr. model:");
  for (const model of MODELS) {
    const calls = results.calls.filter((c) => c.model.letter === model.letter);
    const counts = new Map<ErrorType, number>();
    for (const call of calls) counts.set(call.errorType, (counts.get(call.errorType) ?? 0) + 1);
    const text = [...counts].map(([type, n]) => `${type} ${n}`).join(", ");
    console.log(`  ${model.letter} ${model.provider}: ${calls.length} kald (${text})`);
  }
  console.log(`Kvotefejl i alt (også fra tidligere kørsler): ${results.quotaErrorsTotal}`);
  console.log("Lav arkene med: npx tsx scripts/ai-test/make-sheets.ts");
}

// A small seeded random generator, so the order can be repeated without a package
function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

main();
