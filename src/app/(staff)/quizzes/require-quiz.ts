import { notFound } from "next/navigation";
import { requireStaffUser } from "@/lib/auth/session";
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
  return quiz;
}
