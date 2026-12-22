import { and, eq } from "drizzle-orm";
import { generateToken, hashToken } from "@/lib/auth/token";
import { db } from "./index";
import { team, teamSession } from "./schema";

// Creates the team of a table in a quiz night and returns the token the phone must
// keep in a cookie. Returns undefined if nothing was created: either the table
// already has a team in this quiz night (also when two phones tap at the same moment)
// or another team has taken the name. The caller tells the two apart with tableHasTeam.
export async function createTeam(
  quizNightId: string,
  tableId: string,
  name: string,
) {
  const token = generateToken();
  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(team)
      .values({ quizNightId, tableId, name })
      // No target: both unique rules (table and name) must lead to "nothing created"
      .onConflictDoNothing()
      .returning({ id: team.id });
    if (!row) return false;
    await tx
      .insert(teamSession)
      .values({ teamId: row.id, tokenHash: hashToken(token) });
    return true;
  });
  return created ? token : undefined;
}

// The team a phone belongs to, found from the cookie token. Never from an id the
// client sends.
export async function findTeamByToken(token: string) {
  const [row] = await db
    .select({
      id: team.id,
      quizNightId: team.quizNightId,
      tableId: team.tableId,
      name: team.name,
    })
    .from(teamSession)
    .innerJoin(team, eq(teamSession.teamId, team.id))
    .where(eq(teamSession.tokenHash, hashToken(token)));
  return row;
}

// The team a table already has in a quiz night, or undefined
export async function findTeamAtTable(quizNightId: string, tableId: string) {
  const [row] = await db
    .select({ id: team.id, name: team.name })
    .from(team)
    .where(and(eq(team.quizNightId, quizNightId), eq(team.tableId, tableId)));
  return row;
}

export async function tableHasTeam(quizNightId: string, tableId: string) {
  return (await findTeamAtTable(quizNightId, tableId)) !== undefined;
}

// A phone that lost its cookie joins the table's team again. The table is known from
// the QR code, so whoever can scan the code at the table can come back in (TAB-17).
// Returns the new cookie token, or undefined if the table has no team.
export async function rejoinTeam(quizNightId: string, tableId: string) {
  const existing = await findTeamAtTable(quizNightId, tableId);
  if (!existing) return undefined;
  const token = generateToken();
  await db
    .insert(teamSession)
    .values({ teamId: existing.id, tokenHash: hashToken(token) });
  return token;
}
