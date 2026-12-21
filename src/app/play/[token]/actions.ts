"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { findActiveQuizNight } from "@/lib/db/quiz-nights";
import { createTeam, tableHasTeam } from "@/lib/db/teams";
import { findTableByToken } from "@/lib/db/tables";
import { publish } from "@/lib/realtime/channels";
import { parseTeamName } from "@/lib/team-name";
import { TEAM_COOKIE, TOKEN_FORMAT } from "./team-cookie";

const COOKIE_HOURS = 24;

// error is shown to the team, name is put back in the field so nothing is lost
export type JoinState = { error: string; name: string } | undefined;

export async function joinQuiz(
  _prev: JoinState,
  formData: FormData,
): Promise<JoinState> {
  const qrToken = formData.get("token");
  const rawName = formData.get("name");
  const typedName = typeof rawName === "string" ? rawName : "";
  if (typeof qrToken !== "string" || !TOKEN_FORMAT.test(qrToken)) return;

  const parsed = parseTeamName(rawName);
  if (!parsed.ok) return { error: parsed.error, name: typedName };

  // The table comes from the QR token, and the quiz night from the table's venue.
  // Nothing about the team or the quiz night is trusted from the client.
  const table = await findTableByToken(qrToken);
  if (!table) return;
  const quizNight = await findActiveQuizNight(table.venueId);
  if (!quizNight) return;

  const teamToken = await createTeam(quizNight.id, table.tableId, parsed.name);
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
  } else if (!(await tableHasTeam(quizNight.id, table.tableId))) {
    // Nothing was created and the table has no team, so the name was taken
    return {
      error: "Det holdnavn er allerede taget. Vælg et andet.",
      name: typedName,
    };
  }
  // Also when the table already had a team: the page then explains it
  revalidatePath(`/play/${qrToken}`);
}
