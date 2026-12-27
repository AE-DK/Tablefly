// Makes docs/ai-test/automatisk.csv and the two scoring sheets from results.json.
// Run from the project folder:  npx tsx scripts/ai-test/make-sheets.ts
// The quiz ids are random, and the key (quiz id -> model) goes to prompts/ai-test-noegle.json,
// which git ignores. If the key exists, it is reused, so the ids never change after
// we have started scoring.
import { randomInt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { TEST_PROMPTS } from "./prompts";
import { KEY_PATH, MODELS, callKey, readResults, writeJson, type TestCall } from "./shared";

const OUT_DIR = path.join(process.cwd(), "docs", "ai-test");
const LETTERS = ["A", "B", "C", "D"];

type KeyEntry = {
  quizId: string;
  letter: string;
  provider: string;
  model: string;
  promptId: string;
  round: number;
};

function main() {
  const results = readResults();
  if (!results) {
    console.error("docs/ai-test/results.json findes ikke. Kør testen først.");
    process.exit(1);
  }

  const { scored, notes } = pickScoredQuizzes(results.calls);
  writeCsv("automatisk.csv", automaticRows(results.calls, notes));

  const key = loadOrCreateKey(scored);
  const byKey = new Map(scored.map((call) => [callKey(call), call]));
  const quizzes = key.map((entry) => ({
    quizId: entry.quizId,
    call: byKey.get(`${entry.round}-${entry.promptId}-${entry.letter}`)!,
  }));
  writeCsv("scoring-quiz.csv", quizRows(quizzes));
  writeCsv("scoring-spoergsmaal.csv", questionRows(quizzes));

  const questions = quizzes.reduce((sum, quiz) => sum + (quiz.call.questions?.length ?? 0), 0);
  console.log(`automatisk.csv: ${MODELS.length} modeller, ${results.calls.length} kald.`);
  console.log(`Scoringsark: ${quizzes.length} quizzer og ${questions} spørgsmål.`);
  for (const model of MODELS) {
    const note = notes.get(model.letter);
    if (note) console.log(`  ${model.letter}: ${note}`);
  }
}

// One quiz per model and prompt for the scoring sheets: the first valid answer, from
// round 1, else round 2, else round 3. Every model then has a quiz for every prompt.
// `notes` says, per model, which quizzes come from a later round and why.
function pickScoredQuizzes(calls: TestCall[]) {
  const scored: TestCall[] = [];
  const notes = new Map<string, string>();
  for (const model of MODELS) {
    const lines: string[] = [];
    for (const prompt of TEST_PROMPTS) {
      const tries = calls
        .filter((c) => c.model.letter === model.letter && c.promptId === prompt.id)
        .sort((a, b) => a.round - b.round);
      const first = tries.find((c) => c.errorType === "ingen");
      const failed = tries.filter((c) => !first || c.round < first.round).map(describeFailure);
      if (!first) {
        lines.push(`${prompt.id} mangler (${failed.join(", ")})`);
      } else if (first.round > 1) {
        lines.push(`${prompt.id} fra runde ${first.round} (${failed.join(", ")})`);
        scored.push(first);
      } else {
        scored.push(first);
      }
    }
    notes.set(model.letter, lines.join("; "));
  }
  return { scored, notes };
}

function describeFailure(call: TestCall) {
  const status = call.httpStatus && call.httpStatus !== 200 ? ` HTTP ${call.httpStatus}` : "";
  return `runde ${call.round}: ${call.errorType}${status}`;
}

function automaticRows(calls: TestCall[], notes: Map<string, string>) {
  const header = [
    "model", "udbyder", "model_id",
    "kald", "kald_med_svar", "gyldige", "gyldigt_format_pct",
    "formatfejl", "timeouts", "udbyderfejl", "endt_som_kvote", "kvotefejl_429_i_alt", "stabilitet_pct",
    "median_svartid_ms", "langsomste_svartid_ms",
    "gns_tokens_ind", "gns_tokens_ud", "gns_taenketokens", "gns_tokens_i_alt",
    "antal_ramt", "antal_ramt_pct",
    "spoergsmaal_i_alt", "rigtigt_paa_A_pct", "rigtigt_paa_B_pct", "rigtigt_paa_C_pct", "rigtigt_paa_D_pct",
    "spoergsmaal_med_ens_svar", "scoringsark_fra_senere_runde",
  ];
  const rows = MODELS.map((model) => {
    const all = calls.filter((c) => c.model.letter === model.letter);
    const count = (type: TestCall["errorType"]) => all.filter((c) => c.errorType === type).length;
    // Calls where the model answered (HTTP 2xx), valid or not
    const answered = all.filter((c) => c.errorType === "ingen" || c.errorType === "format");
    const valid = all.filter((c) => c.errorType === "ingen");
    // Calls that ended as "kvote" say nothing about the model, so stability leaves them out
    const measured = all.filter((c) => c.errorType !== "kvote");
    const stable = measured.filter((c) => c.errorType !== "timeout" && c.errorType !== "udbyderfejl");
    const durations = answered.map((c) => c.durationMs);
    const questions = valid.flatMap((c) => c.questions ?? []);
    const correctAt = (i: number) => questions.filter((q) => q.options[i]?.isCorrect).length;
    const hit = valid.filter((c) => c.questionCount === c.requestedCount).length;

    return [
      model.letter, model.provider, model.id,
      all.length, answered.length, valid.length, percent(valid.length, answered.length),
      count("format"), count("timeout"), count("udbyderfejl"), count("kvote"),
      all.reduce((sum, c) => sum + c.quotaErrors, 0), percent(stable.length, measured.length),
      median(durations), durations.length ? Math.max(...durations) : "",
      average(valid.map((c) => c.tokens.input)),
      average(valid.map((c) => c.tokens.output)),
      average(valid.map((c) => c.tokens.thinking)),
      average(valid.map((c) => sumKnown(c.tokens.input, c.tokens.output))),
      hit, percent(hit, valid.length),
      questions.length, ...[0, 1, 2, 3].map((i) => percent(correctAt(i), questions.length)),
      questions.filter(hasEqualOptions).length,
      notes.get(model.letter) || "ingen",
    ];
  });
  return [header, ...rows];
}

function quizRows(quizzes: { quizId: string; call: TestCall }[]) {
  const header = [
    "quiz_id", "prompt", "titel", "antal_spoergsmaal",
    "sprog_enes", "sprog_abdul", "relevans_enes", "relevans_abdul", "note",
  ];
  const rows = quizzes.map(({ quizId, call }) => [
    quizId, promptText(call.promptId), call.title ?? "", call.questionCount ?? "",
    "", "", "", "", "",
  ]);
  return [header, ...rows];
}

function questionRows(quizzes: { quizId: string; call: TestCall }[]) {
  const header = [
    "quiz_id", "prompt", "nr", "spoergsmaal", "svar_A", "svar_B", "svar_C", "svar_D",
    "markeret_rigtigt", "fakta", "kilde", "note",
  ];
  const rows = quizzes.flatMap(({ quizId, call }) =>
    (call.questions ?? []).map((question, i) => {
      const correct = question.options.findIndex((o) => o.isCorrect);
      return [
        quizId, promptText(call.promptId), i + 1, question.text,
        ...question.options.map((o) => o.text),
        `${LETTERS[correct]}: ${question.options[correct].text}`,
        "", "", "",
      ];
    }),
  );
  return [header, ...rows];
}

function loadOrCreateKey(scored: TestCall[]): KeyEntry[] {
  if (existsSync(KEY_PATH)) {
    const key = (JSON.parse(readFileSync(KEY_PATH, "utf8")) as { quizzes: KeyEntry[] }).quizzes;
    const keyed = new Set(key.map((e) => `${e.round}-${e.promptId}-${e.letter}`));
    const same = key.length === scored.length && scored.every((call) => keyed.has(callKey(call)));
    if (!same) {
      console.error(
        "prompts/ai-test-noegle.json passer ikke til results.json. Slet nøglen kun, " +
          "hvis I ikke er begyndt at score, for så får quizzerne nye id'er.",
      );
      process.exit(1);
    }
    return key;
  }

  // crypto and not a seed: with a seed in the repo, anyone could work out the key
  const shuffled = [...scored];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const key = shuffled.map((call, i) => ({
    quizId: `Q${String(i + 1).padStart(2, "0")}`,
    letter: call.model.letter,
    provider: call.model.provider,
    model: call.model.id,
    promptId: call.promptId,
    round: call.round,
  }));
  writeJson(KEY_PATH, { createdAt: new Date().toISOString(), quizzes: key });
  return key;
}

// Two or more options that are the same, ignoring upper/lower case and spaces
function hasEqualOptions(question: { options: { text: string }[] }) {
  const normalized = question.options.map((o) => o.text.toLocaleLowerCase("da").replace(/\s+/g, ""));
  return new Set(normalized).size < normalized.length;
}

function promptText(promptId: string) {
  return TEST_PROMPTS.find((p) => p.id === promptId)?.text ?? promptId;
}

function percent(part: number, whole: number) {
  return whole === 0 ? "" : decimal((part / whole) * 100);
}

function median(values: number[]) {
  if (values.length === 0) return "";
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

// Average of the values the provider reported. Empty if it reported none.
function average(values: (number | null)[]) {
  const known = values.filter((v): v is number => v !== null);
  return known.length === 0 ? "" : decimal(known.reduce((a, b) => a + b, 0) / known.length);
}

function sumKnown(a: number | null, b: number | null) {
  return a === null || b === null ? null : a + b;
}

// Danish Excel reads a comma as the decimal mark
function decimal(value: number) {
  return value.toFixed(1).replace(".", ",");
}

// Semicolons and UTF-8 with BOM, so the file opens in Danish Excel and Google Sheets
function writeCsv(fileName: string, rows: (string | number)[][]) {
  const lines = rows.map((row) => row.map((cell) => csvCell(String(cell))).join(";"));
  writeFileSync(path.join(OUT_DIR, fileName), `\uFEFF${lines.join("\r\n")}\r\n`, "utf8");
}

function csvCell(text: string) {
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

main();
