"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { requireStaffUser } from "@/lib/auth/session";
import {
  addQuestion,
  createQuiz,
  deleteQuestion,
  renameQuiz,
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

const TITLE_ERROR = "Skriv en titel på 1-80 tegn.";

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

  const added =
    isUuid(quizId) &&
    (await addQuestion(user.venueId, quizId, result.question));
  if (!added) notFound();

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

  const quizId = isUuid(questionId)
    ? await updateQuestion(user.venueId, questionId, result.question)
    : undefined;
  if (!quizId) notFound();

  revalidatePath("/quizzes", "layout");
  redirect(`/quizzes/${quizId}`);
}

export async function removeQuestion(questionId: string) {
  const user = await requireStaffUser();

  const quizId = isUuid(questionId)
    ? await deleteQuestion(user.venueId, questionId)
    : undefined;
  if (!quizId) notFound();

  revalidatePath("/quizzes", "layout");
  redirect(`/quizzes/${quizId}`);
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
