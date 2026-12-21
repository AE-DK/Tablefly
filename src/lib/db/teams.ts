import { and, eq } from "drizzle-orm";
import { generateToken, hashToken } from "@/lib/auth/token";
import { db } from "./index";
import { team } from "./schema";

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
  const inserted = await db
    .insert(team)
    .values({ quizNightId, tableId, name, tokenHash: hashToken(token) })
    // No target: both unique rules (table and name) must lead to "nothing created"
    .onConflictDoNothing()
    .returning({ id: team.id });
  return inserted.length > 0 ? token : undefined;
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
    .from(team)
    .where(eq(team.tokenHash, hashToken(token)));
  return row;
}

export async function tableHasTeam(quizNightId: string, tableId: string) {
  const [row] = await db
    .select({ id: team.id })
    .from(team)
    .where(and(eq(team.quizNightId, quizNightId), eq(team.tableId, tableId)));
  return row !== undefined;
}
