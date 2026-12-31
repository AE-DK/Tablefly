"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect, RedirectType } from "next/navigation";
import { requireStaffUser } from "@/lib/auth/session";
import {
  closeAnswers,
  createQuizNight,
  endQuizNight,
  nextQuestion,
  startQuiz,
} from "@/lib/db/quiz-nights";
import { isUuid } from "@/lib/quiz/is-uuid";

// The ids below come from the browser and can be changed by the user. The venue always
// comes from the logged-in user, and the database functions check that they belong
// together (N4).

export async function openQuizNight(quizId: string) {
  const user = await requireStaffUser();

  const result = isUuid(quizId)
    ? await createQuizNight(user.venueId, quizId)
    : "not-found";
  if (result === "not-found") notFound();

  revalidatePath("/quizzes", "layout");
  // "no-questions", "not-approved" or "already-active": we stay on the page of the
  // quiz. It is shown again with the newest data, and then it explains why the quiz
  // night cannot start (also to an old tab that still showed the start button).
  if (typeof result !== "string") redirect(`/quiz-nights/${result.quizNightId}`);
}

export async function startQuizAction(quizNightId: string) {
  const user = await requireStaffUser();
  const changed =
    isUuid(quizNightId) && (await startQuiz(user.venueId, quizNightId));
  showQuizNight(quizNightId, changed);
}

// questionId is the question that was on the page when the button was clicked
export async function closeAnswersAction(
  quizNightId: string,
  questionId: string,
) {
  const user = await requireStaffUser();
  const changed =
    isUuid(quizNightId) &&
    isUuid(questionId) &&
    (await closeAnswers(user.venueId, quizNightId, questionId));
  showQuizNight(quizNightId, changed);
}

export async function nextQuestionAction(
  quizNightId: string,
  questionId: string,
) {
  const user = await requireStaffUser();
  const changed =
    isUuid(quizNightId) &&
    isUuid(questionId) &&
    (await nextQuestion(user.venueId, quizNightId, questionId));
  showQuizNight(quizNightId, changed);
}

export async function endQuizNightAction(quizNightId: string) {
  const user = await requireStaffUser();
  const changed =
    isUuid(quizNightId) && (await endQuizNight(user.venueId, quizNightId));
  showQuizNight(quizNightId, changed);
}

// Every transition ends here, so the page always shows the state in the database.
// If nothing was changed, the page also tells that the quiz night has moved on. Is it
// another venue's quiz night, then the page itself answers "not found".
function showQuizNight(quizNightId: string, changed: boolean): never {
  if (!isUuid(quizNightId)) notFound();

  revalidatePath(`/quiz-nights/${quizNightId}`);
  // The pages of the quizzes show if a quiz night is active
  revalidatePath("/quizzes", "layout");
  // "replace", so the back button leaves the page instead of going through every click
  redirect(
    `/quiz-nights/${quizNightId}${changed ? "" : "?notice=moved"}`,
    RedirectType.replace,
  );
}
