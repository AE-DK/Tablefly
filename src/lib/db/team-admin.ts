import { and, eq } from "drizzle-orm";
import { publish } from "@/lib/realtime/channels";
import { db } from "./index";
import { answer, quizNight, team } from "./schema";

// TAB-87: the quizmaster renames or removes a team. The tables team and answer belong
// to the teams' side (lib/db/teams.ts), so these are in a file of their own.
//
// "not-found": the team does not exist (also when it was just removed in another tab)
//   or its quiz night belongs to another venue (N4)
// "finished": the quiz night is over, and its history must not change
export type RemoveTeamResult = "not-found" | "finished" | "removed";
export type RenameTeamResult = "not-found" | "finished" | "name-taken" | "renamed";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Finds the team through its quiz night, so the venue is checked (N4). "for update"
// locks both rows until the transaction is done:
// - the team: an answer from the team at the same moment waits for us
// - the quiz night: it cannot be finished while we change the team
async function lockTeam(tx: Transaction, venueId: string, teamId: string) {
  const [found] = await tx
    .select({ quizNightId: team.quizNightId, status: quizNight.status })
    .from(team)
    .innerJoin(quizNight, eq(quizNight.id, team.quizNightId))
    .where(and(eq(team.id, teamId), eq(quizNight.venueId, venueId)))
    .for("update");
  return found;
}

// name must already be checked with parseTeamName (src/lib/team-name.ts), the same
// rules as when a team joins. The unique index team_name_per_quiz_night decides if the
// name is free, whatever the capital letters, also if a team joins at the same moment.
export async function renameTeam(
  venueId: string,
  teamId: string,
  name: string,
): Promise<RenameTeamResult> {
  let quizNightId: string | undefined;
  try {
    const result = await db.transaction(async (tx): Promise<RenameTeamResult> => {
      const found = await lockTeam(tx, venueId, teamId);
      if (!found) return "not-found";
      if (found.status === "finished") return "finished";

      await tx.update(team).set({ name }).where(eq(team.id, teamId));
      quizNightId = found.quizNightId;
      return "renamed";
    });
    // The big screen and the team's phone show the new name
    if (quizNightId) publish(quizNightId);
    return result;
  } catch (error) {
    // The error ends the transaction, so it is caught outside it
    if (isNameTaken(error)) return "name-taken";
    throw error;
  }
}

// The team's answers go with it, so the standings are counted without them (they are
// never stored). The phones' sessions follow the team (cascade on team_session).
export async function removeTeam(
  venueId: string,
  teamId: string,
): Promise<RemoveTeamResult> {
  let quizNightId: string | undefined;
  const result = await db.transaction(async (tx): Promise<RemoveTeamResult> => {
    const found = await lockTeam(tx, venueId, teamId);
    if (!found) return "not-found";
    if (found.status === "finished") return "finished";

    await tx.delete(answer).where(eq(answer.teamId, teamId));
    await tx.delete(team).where(eq(team.id, teamId));
    quizNightId = found.quizNightId;
    return "removed";
  });
  // The big screen, the quizmaster's page and the team's own phone fetch themselves again
  if (quizNightId) publish(quizNightId);
  return result;
}

// Postgres error 23505 (unique violation) on the index for team names. drizzle puts
// the error from the database driver in "cause".
function isNameTaken(error: unknown) {
  if (typeof error !== "object" || error === null || !("cause" in error)) {
    return false;
  }
  const cause = error.cause as { code?: string; constraint?: string } | undefined;
  return cause?.code === "23505" && cause.constraint === "team_name_per_quiz_night";
}
