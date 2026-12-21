"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { findActiveQuizNight } from "@/lib/db/quiz-nights";
import { createTeam } from "@/lib/db/teams";
import { findTableByToken } from "@/lib/db/tables";
import { publish } from "@/lib/realtime/channels";
import { TEAM_COOKIE, TOKEN_FORMAT } from "./team-cookie";

const COOKIE_HOURS = 24;

export async function joinQuiz(formData: FormData) {
  const qrToken = formData.get("token");
  if (typeof qrToken !== "string" || !TOKEN_FORMAT.test(qrToken)) return;

  // The table comes from the QR token, and the quiz night from the table's venue.
  // Nothing about the team or the quiz night is trusted from the client.
  const table = await findTableByToken(qrToken);
  if (!table) return;
  const quizNight = await findActiveQuizNight(table.venueId);
  if (!quizNight) return;

  const teamToken = await createTeam(
    quizNight.id,
    table.tableId,
    table.tableName,
  );
  if (teamToken) {
    const cookieStore = await cookies();
    cookieStore.set(TEAM_COOKIE, teamToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: COOKIE_HOURS * 60 * 60,
      path: "/play",
    });
    publish(quizNight.id);
  }
  // Also when the table already had a team: the page then explains it
  revalidatePath(`/play/${qrToken}`);
}
