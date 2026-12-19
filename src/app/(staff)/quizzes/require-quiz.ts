import { notFound } from "next/navigation";
import { requireStaffUser } from "@/lib/auth/session";
import { findActiveQuizNight } from "@/lib/db/quiz-nights";
import { getQuiz } from "@/lib/db/quizzes";
import { isUuid } from "@/lib/quiz/is-uuid";

// Every page about one quiz starts here. It gives the quiz from the URL, but only
// if it belongs to the logged-in user's venue (N4).
export async function requireQuiz(quizId: string) {
  const user = await requireStaffUser();
  const quiz = isUuid(quizId)
    ? await getQuiz(user.venueId, quizId)
    : undefined;
  if (!quiz) notFound();

  const activeQuizNight = await findActiveQuizNight(user.venueId);
  return {
    ...quiz,
    // The venue's active quiz night, which can be with another quiz
    activeQuizNight,
    // Only set when this quiz is being played. Then its questions cannot change.
    lockedBy:
      activeQuizNight?.quizId === quiz.id ? activeQuizNight : undefined,
  };
}
