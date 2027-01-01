"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect, RedirectType } from "next/navigation";
import { requireStaffUser } from "@/lib/auth/session";
import {
  closeAnswers,
  createQuizNight,
  deleteQuizNight,
  endQuizNight,
  nextQuestion,
  startQuiz,
} from "@/lib/db/quiz-nights";
import { removeTeam, renameTeam } from "@/lib/db/team-admin";
import { isUuid } from "@/lib/quiz/is-uuid";
import { parseTeamName } from "@/lib/team-name";

// On an error we send back what was typed, so the field can show it again. saved tells
// the form to close.
export type RenameTeamState =
  | { error?: string; saved?: boolean; name: string }
  | undefined;

const RENAME_ERRORS = {
  "not-found": "Holdet er ikke længere med i quizaftenen.",
  finished: "Quizaftenen er slut, så holdene kan ikke ændres.",
  "name-taken": "Navnet er allerede taget i denne quizaften.",
};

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

// TAB-89. If the quiz has started meanwhile (another tab or device), nothing is deleted,
// and the page shows the quiz night as it is now.
export async function deleteQuizNightAction(quizNightId: string) {
  const user = await requireStaffUser();

  const result = isUuid(quizNightId)
    ? await deleteQuizNight(user.venueId, quizNightId)
    : "not-found";
  if (result === "not-found") notFound();
  if (result === "started") showQuizNight(quizNightId, false);

  revalidatePath("/quiz-nights", "layout");
  revalidatePath("/quizzes", "layout");
  redirect("/quiz-nights?deleted=1", RedirectType.replace);
}

// TAB-87. The name follows the same rules as when the team joined (parseTeamName).
// The page stays, so the quizmaster keeps the place in the list.
export async function renameTeamAction(
  teamId: string,
  _prev: RenameTeamState,
  formData: FormData,
): Promise<RenameTeamState> {
  const user = await requireStaffUser();

  const rawName = formData.get("name");
  const typed = typeof rawName === "string" ? rawName : "";
  const parsed = parseTeamName(rawName);
  if (!parsed.ok) return { error: parsed.error, name: typed };

  const result = isUuid(teamId)
    ? await renameTeam(user.venueId, teamId, parsed.name)
    : "not-found";
  if (result !== "renamed") return { error: RENAME_ERRORS[result], name: typed };

  revalidatePath("/quiz-nights", "layout");
  return { saved: true, name: parsed.name };
}

// TAB-87. quizNightId is only used to show the page again. The team is found with
// teamId and the venue, so a wrong quizNightId cannot remove anything. A team that is
// already gone (another tab) or a finished quiz night shows the page as it is now.
export async function removeTeamAction(quizNightId: string, teamId: string) {
  const user = await requireStaffUser();
  const result = isUuid(teamId)
    ? await removeTeam(user.venueId, teamId)
    : "not-found";
  showQuizNight(quizNightId, result === "removed");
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
