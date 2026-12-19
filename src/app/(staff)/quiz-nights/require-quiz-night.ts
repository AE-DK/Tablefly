import { notFound } from "next/navigation";
import { requireStaffUser } from "@/lib/auth/session";
import { getQuizNight } from "@/lib/db/quiz-nights";
import { isUuid } from "@/lib/quiz/is-uuid";

// Every page about one quiz night starts here, like requireQuiz does for a quiz. It
// gives the quiz night from the URL, but only if it belongs to the logged-in user's
// venue (N4).
export async function requireQuizNight(quizNightId: string) {
  const user = await requireStaffUser();
  const quizNight = isUuid(quizNightId)
    ? await getQuizNight(user.venueId, quizNightId)
    : undefined;
  if (!quizNight) notFound();
  return quizNight;
}
