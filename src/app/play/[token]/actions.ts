"use server";

import { revalidatePath } from "next/cache";
import { findActiveQuizNight } from "@/lib/db/quiz-nights";
import { createTeam, rejoinTeam, tableHasTeam } from "@/lib/db/teams";
import { findTableByToken } from "@/lib/db/tables";
import { publish } from "@/lib/realtime/channels";
import { parseTeamName } from "@/lib/team-name";
import { setTeamCookie, TOKEN_FORMAT } from "./team-cookie";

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
    await setTeamCookie(teamToken);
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

// "We are the team at this table": a phone without the team's cookie gets a new one
export async function rejoinQuiz(formData: FormData) {
  const qrToken = formData.get("token");
  if (typeof qrToken !== "string" || !TOKEN_FORMAT.test(qrToken)) return;

  const table = await findTableByToken(qrToken);
  if (!table) return;
  const quizNight = await findActiveQuizNight(table.venueId);
  if (!quizNight) return;

  const teamToken = await rejoinTeam(quizNight.id, table.tableId);
  if (teamToken) await setTeamCookie(teamToken);
  revalidatePath(`/play/${qrToken}`);
}
