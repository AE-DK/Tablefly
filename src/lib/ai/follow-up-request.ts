// TAB-19: the quizmaster asks the AI to make one question harder or replace it.
// Only imports types, so the page can use the names without pulling in anything that
// reads the API keys (N2).
import type { QuestionInput } from "@/lib/quiz/validate-question";
import type { ChatMessage } from "./types";

export const FOLLOW_UP_MODES = ["harder", "replace"] as const;
export type FollowUpMode = (typeof FOLLOW_UP_MODES)[number];

export const MAX_WISH = 200;

export function isFollowUpMode(value: string): value is FollowUpMode {
  return (FOLLOW_UP_MODES as readonly string[]).includes(value);
}

// A conversation of three messages: the question as it is now is sent as the AI's
// earlier answer, so the follow-up is about that question. The system prompt is
// unchanged, so its rules (Danish, four different options and so on) still apply.
export function buildFollowUpMessages(request: {
  mode: FollowUpMode;
  quizTitle: string;
  question: QuestionInput;
  otherQuestions: string[];
  wish: string;
}): ChatMessage[] {
  const { mode, quizTitle, question, otherQuestions, wish } = request;

  // The same shape as QUIZ_JSON_SCHEMA, because that is how the AI answers
  const current = {
    title: quizTitle,
    questions: [
      {
        text: question.text,
        options: question.options.map((option) => option.text),
        correctIndex: question.options.findIndex((option) => option.isCorrect),
      },
    ],
  };

  const lines =
    mode === "harder"
      ? [
          "Gør spørgsmålet sværere. Behold emnet, og skriv fire svarmuligheder, hvor de forkerte er sværere at skelne fra det rigtige. Svar med præcis 1 spørgsmål.",
        ]
      : replaceLines(otherQuestions);
  if (wish !== "") lines.push(`Quizmasterens ønske: ${wish}`);

  return [
    { role: "user", content: `Lav en quiz med 1 spørgsmål til quizzen "${quizTitle}".` },
    { role: "assistant", content: JSON.stringify(current) },
    { role: "user", content: lines.join("\n") },
  ];
}

function replaceLines(otherQuestions: string[]) {
  // Without other questions there is nothing to avoid, so the sentence is left out
  if (otherQuestions.length === 0) {
    return [
      "Erstat spørgsmålet med et nyt spørgsmål, der passer til quizzen.",
      "Svar med præcis 1 spørgsmål.",
    ];
  }
  return [
    "Erstat spørgsmålet med et nyt spørgsmål, der passer til quizzen. Det må ikke spørge om det samme som quizzens andre spørgsmål:",
    ...otherQuestions.map((text) => `- ${text}`),
    "Svar med præcis 1 spørgsmål.",
  ];
}
