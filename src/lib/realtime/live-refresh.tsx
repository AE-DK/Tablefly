"use client";

import { useRouter } from "next/navigation";
import { useQuizNightEvents } from "./use-quiz-night-events";

/**
 * Put this on a page, and the page follows the quiz night in realtime: on every
 * signal it fetches itself again from the server with router.refresh(). The server
 * then decides what the page may show, exactly as on the first visit.
 *
 * Leave it out when the quiz night is finished, so the connection is closed.
 */
export function LiveRefresh({ quizNightId }: { quizNightId: string }) {
  const router = useRouter();
  useQuizNightEvents(quizNightId, () => router.refresh());
  return null;
}
