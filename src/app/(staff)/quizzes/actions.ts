"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import {
  buildFollowUpMessages,
  isFollowUpMode,
  MAX_WISH,
} from "@/lib/ai/follow-up-request";
import { generateQuizWithFallback } from "@/lib/ai/generate-quiz-with-fallback";
import {
  buildQuizMessages,
  validateQuizRequest,
  type QuizRequestErrors,
} from "@/lib/ai/quiz-request";
import type { AiErrorType } from "@/lib/ai/types";
import { tooManyAttempts } from "@/lib/auth/rate-limit";
import { requireStaffUser } from "@/lib/auth/session";
import { findActiveQuizNight } from "@/lib/db/quiz-nights";
import {
  addAiQuestions,
  addQuestion,
  approveAllQuestions,
  approveQuestion,
  createQuiz,
  deleteQuestion,
  deleteQuiz,
  getQuiz,
  renameQuiz,
  replaceQuestionWithAi,
  updateQuestion,
} from "@/lib/db/quizzes";
import { isUuid } from "@/lib/quiz/is-uuid";
import {
  validateQuestion,
  type QuestionInput,
} from "@/lib/quiz/validate-question";

// On an error we send back what was typed, so the form can show it again
export type TitleState =
  | { error?: string; saved?: boolean; title: string }
  | undefined;
export type QuestionState =
  | { error: string; question: QuestionInput }
  | undefined;
export type AiRequestState =
  | {
      error?: string;
      errors?: QuizRequestErrors;
      values: { topic: string; count: string; difficulty: string };
    }
  | undefined;
export type AiFollowUpState =
  | { error?: string; wishError?: string; wish: string }
  | undefined;

const TITLE_ERROR = "Skriv en titel på 1-80 tegn.";
const LOCKED_ERROR =
  "Quizzen er i gang, så spørgsmålene kan ikke ændres, før quizaftenen er slut.";

// At most 10 AI requests per venue per hour, so one venue cannot use up the free
// quota of the AI service for everybody. A request counts once, also when the
// fallback is used. The AI page and the follow-ups on a question share the limit.
const AI_REQUESTS_PER_HOUR = 10;
const HOUR_MS = 60 * 60 * 1000;
const AI_LIMIT_ERROR =
  "Du har bedt AI om meget på kort tid. Prøv igen om lidt.";
const AI_ERRORS: Record<AiErrorType | "not-configured", string> = {
  // TAB-11: the answer was not four options with exactly one correct (and so on)
  format: "AI's svar kunne ikke bruges, så intet er gemt. Prøv igen.",
  quota: "AI-tjenesten har travlt lige nu. Prøv igen om lidt.",
  timeout: "AI svarede ikke i tide. Prøv igen.",
  provider: "AI-tjenesten svarede med en fejl. Prøv igen om lidt.",
  "not-configured": "AI er ikke sat op på serveren.",
};

export async function addQuiz(
  _prev: TitleState,
  formData: FormData,
): Promise<TitleState> {
  // The venue comes from the logged-in user, never from the form (N4)
  const user = await requireStaffUser();

  const title = readText(formData.get("title"));
  if (!isValidTitle(title)) return { error: TITLE_ERROR, title };

  const quizId = await createQuiz(user.venueId, title);
  // "layout" also refreshes the pages below /quizzes
  revalidatePath("/quizzes", "layout");
  redirect(`/quizzes/${quizId}`);
}

// The ids below come from the browser and can be changed by the user. The database
// functions check that they belong to the venue. If not, we answer "not found".

export async function saveTitle(
  quizId: string,
  _prev: TitleState,
  formData: FormData,
): Promise<TitleState> {
  const user = await requireStaffUser();

  const title = readText(formData.get("title"));
  if (!isValidTitle(title)) return { error: TITLE_ERROR, title };

  const saved =
    isUuid(quizId) && (await renameQuiz(user.venueId, quizId, title));
  if (!saved) notFound();

  revalidatePath("/quizzes", "layout");
  return { saved: true, title };
}

export async function saveNewQuestion(
  quizId: string,
  _prev: QuestionState,
  formData: FormData,
): Promise<QuestionState> {
  const user = await requireStaffUser();

  const input = readQuestion(formData);
  const result = validateQuestion(input);
  if (!result.ok) return { error: result.error, question: input };

  const added = isUuid(quizId)
    ? await addQuestion(user.venueId, quizId, result.question)
    : "not-found";
  if (added === "not-found") notFound();
  if (added === "locked") return { error: LOCKED_ERROR, question: input };

  revalidatePath("/quizzes", "layout");
  redirect(`/quizzes/${quizId}`);
}

export async function saveQuestion(
  questionId: string,
  _prev: QuestionState,
  formData: FormData,
): Promise<QuestionState> {
  const user = await requireStaffUser();

  const input = readQuestion(formData);
  const result = validateQuestion(input);
  if (!result.ok) return { error: result.error, question: input };

  const updated = isUuid(questionId)
    ? await updateQuestion(user.venueId, questionId, result.question)
    : "not-found";
  if (updated === "not-found") notFound();
  if (updated === "locked") return { error: LOCKED_ERROR, question: input };

  revalidatePath("/quizzes", "layout");
  redirect(`/quizzes/${updated.quizId}`);
}

export async function removeQuestion(questionId: string) {
  const user = await requireStaffUser();

  const removed = isUuid(questionId)
    ? await deleteQuestion(user.venueId, questionId)
    : "not-found";
  if (removed === "not-found") notFound();

  revalidatePath("/quizzes", "layout");
  // When the quiz is locked we stay on the page, and it explains why
  if (removed !== "locked") redirect(`/quizzes/${removed.quizId}`);
}

// TAB-88. When the quiz is being played or has been played, we stay on its page: it is
// shown again with the newest data, and then it explains why it cannot be deleted
// (also to an old tab that still showed the button).
export async function removeQuiz(quizId: string) {
  const user = await requireStaffUser();

  const result = isUuid(quizId)
    ? await deleteQuiz(user.venueId, quizId)
    : "not-found";
  if (result === "not-found") notFound();

  revalidatePath("/quizzes", "layout");
  if (result === "deleted") redirect("/quizzes?deleted=1");
}

// Asks the AI for questions and adds them to the quiz as drafts (TAB-9, TAB-10).
// generateQuizWithFallback reads the API keys, so it may only be called from server
// code like this action and never be imported in a "use client" file (N2).
export async function requestAiQuestions(
  quizId: string,
  _prev: AiRequestState,
  formData: FormData,
): Promise<AiRequestState> {
  const user = await requireStaffUser();

  const values = {
    topic: readText(formData.get("topic")),
    count: readText(formData.get("count")),
    difficulty: readText(formData.get("difficulty")),
  };
  const checked = validateQuizRequest(values);
  if (!checked.ok) return { errors: checked.errors, values };

  // Checked before the AI call, so no call is wasted on a quiz that cannot change.
  // addAiQuestions checks again, because a quiz night can start while the AI works.
  const quiz = isUuid(quizId)
    ? await getQuiz(user.venueId, quizId)
    : undefined;
  if (!quiz) notFound();
  const activeQuizNight = await findActiveQuizNight(user.venueId);
  if (activeQuizNight?.quizId === quiz.id) {
    return { error: LOCKED_ERROR, values };
  }

  if (tooManyAttempts(`ai:${user.venueId}`, AI_REQUESTS_PER_HOUR, HOUR_MS)) {
    return { error: AI_LIMIT_ERROR, values };
  }

  // Nothing is saved on an error, and the form keeps what was typed
  const result = await generateQuizWithFallback(
    buildQuizMessages(checked.request),
  );
  if (!result.ok) return { error: AI_ERRORS[result.error], values };

  // The model can send more than asked for (up to 20 pass the format check). The
  // quizmaster chose the number, so we keep only that many. Fewer are kept as they
  // are, and the message on the quiz page tells the real number.
  const questions = result.questions.slice(0, checked.request.count);
  const added = await addAiQuestions(user.venueId, quiz.id, questions);
  if (added === "not-found") notFound();
  if (added === "locked") return { error: LOCKED_ERROR, values };

  revalidatePath("/quizzes", "layout");
  // The quiz page shows how many were added, see AiAddedNotice
  redirect(`/quizzes/${quiz.id}?ai=${questions.length}`);
}

// TAB-19: the AI makes one question harder or replaces it. The result is always an AI
// draft in the same place in the quiz. The steps are the same as in requestAiQuestions.
export async function requestAiFollowUp(
  quizId: string,
  questionId: string,
  _prev: AiFollowUpState,
  formData: FormData,
): Promise<AiFollowUpState> {
  const user = await requireStaffUser();

  // "mode" is the name of the button that was pressed
  const mode = readText(formData.get("mode"));
  const wish = readText(formData.get("wish"));
  if (wish.length > MAX_WISH) {
    return { wishError: `Skriv højst ${MAX_WISH} tegn.`, wish };
  }
  if (!isFollowUpMode(mode)) return { error: "Vælg en af knapperne.", wish };

  // Checked before the AI call, so no call is wasted on a quiz that cannot change.
  // replaceQuestionWithAi checks again, because a quiz night can start while the AI works.
  const quiz =
    isUuid(quizId) && isUuid(questionId)
      ? await getQuiz(user.venueId, quizId)
      : undefined;
  const current = quiz?.questions.find((q) => q.id === questionId);
  if (!quiz || !current) notFound();
  const activeQuizNight = await findActiveQuizNight(user.venueId);
  if (activeQuizNight?.quizId === quiz.id) return { error: LOCKED_ERROR, wish };

  if (tooManyAttempts(`ai:${user.venueId}`, AI_REQUESTS_PER_HOUR, HOUR_MS)) {
    return { error: AI_LIMIT_ERROR, wish };
  }

  const result = await generateQuizWithFallback(
    buildFollowUpMessages({
      mode,
      quizTitle: quiz.title,
      question: current,
      otherQuestions: quiz.questions
        .filter((q) => q.id !== current.id)
        .map((q) => q.text),
      wish,
    }),
  );
  if (!result.ok) return { error: AI_ERRORS[result.error], wish };

  // We asked for one question. If the model sends more, only the first is used.
  const replaced = await replaceQuestionWithAi(
    user.venueId,
    current.id,
    result.questions[0],
  );
  if (replaced === "not-found") notFound();
  if (replaced === "locked") return { error: LOCKED_ERROR, wish };

  revalidatePath("/quizzes", "layout");
  // The question page shows a message for ?ai=harder and ?ai=replace
  redirect(`/quizzes/${quiz.id}/questions/${current.id}?ai=${mode}`);
}

// The two approvals stay on the quiz page, so the quizmaster keeps the place in a
// long list. When the quiz is locked, the page explains why nothing happened.
export async function approveQuestionAction(questionId: string) {
  const user = await requireStaffUser();

  const approved = isUuid(questionId)
    ? await approveQuestion(user.venueId, questionId)
    : "not-found";
  if (approved === "not-found") notFound();

  revalidatePath("/quizzes", "layout");
}

export async function approveAllQuestionsAction(quizId: string) {
  const user = await requireStaffUser();

  const approved = isUuid(quizId)
    ? await approveAllQuestions(user.venueId, quizId)
    : "not-found";
  if (approved === "not-found") notFound();

  revalidatePath("/quizzes", "layout");
}

// A form field can also be a file or missing, so we only accept text
function readText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidTitle(title: string) {
  return title.length >= 1 && title.length <= 80;
}

// The form has four "option" fields, and "correct" is the number of the chosen one
function readQuestion(formData: FormData): QuestionInput {
  const correct = formData.get("correct");
  return {
    text: readText(formData.get("text")),
    options: formData.getAll("option").map((option, index) => ({
      text: readText(option),
      isCorrect: correct === String(index),
    })),
  };
}
