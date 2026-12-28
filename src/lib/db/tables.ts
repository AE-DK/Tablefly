import { and, asc, eq, ne, sql } from "drizzle-orm";
import { generateToken } from "@/lib/auth/token";
import { db } from "./index";
import { team, venue, venueLogo, venueTable } from "./schema";

export function listTables(venueId: string) {
  return db
    .select()
    .from(venueTable)
    .where(eq(venueTable.venueId, venueId))
    .orderBy(asc(venueTable.name));
}

// Returns false if the venue already has a table with this name
export async function createTable(venueId: string, name: string) {
  const inserted = await db
    .insert(venueTable)
    .values({
      venueId,
      name,
      // 16 random bytes = 128 bits, enough to be unguessable and short enough for a clean QR code
      qrToken: generateToken().slice(0, 32),
    })
    .onConflictDoNothing({ target: [venueTable.venueId, venueTable.name] })
    .returning({ id: venueTable.id });
  return inserted.length > 0;
}

// Used by the guests' QR page. The token alone identifies the table. The ids are
// for the server only: they must never be sent on to the browser.
export async function findTableByToken(qrToken: string) {
  const [row] = await db
    .select({
      tableId: venueTable.id,
      venueId: venue.id,
      tableName: venueTable.name,
      venueName: venue.name,
      venueDesign: venue.design,
      logoUpdatedAt: venueLogo.updatedAt,
    })
    .from(venueTable)
    .innerJoin(venue, eq(venueTable.venueId, venue.id))
    .leftJoin(venueLogo, eq(venueLogo.venueId, venue.id))
    .where(eq(venueTable.qrToken, qrToken));
  return row;
}

// The venue is part of every condition, so a venue can only change its own tables (N4).
// The QR token stays the same, so codes that are already printed keep working.
export async function renameTable(venueId: string, tableId: string, name: string) {
  const [taken] = await db
    .select({ id: venueTable.id })
    .from(venueTable)
    .where(
      and(
        eq(venueTable.venueId, venueId),
        eq(venueTable.name, name),
        ne(venueTable.id, tableId),
      ),
    );
  if (taken) return "exists";

  const updated = await db
    .update(venueTable)
    .set({ name })
    .where(and(eq(venueTable.id, tableId), eq(venueTable.venueId, venueId)))
    .returning({ id: venueTable.id });
  return updated.length > 0 ? "renamed" : "not-found";
}

// A table that has had a team cannot be deleted: the team and its answers belong to a
// quiz night that is part of the venue's history (see decision 28). One statement, so a
// team that joins at the same moment cannot be missed.
export async function deleteTable(venueId: string, tableId: string) {
  const deleted = await db
    .delete(venueTable)
    .where(
      and(
        eq(venueTable.id, tableId),
        eq(venueTable.venueId, venueId),
        sql`not exists (select 1 from ${team} where ${team.tableId} = ${venueTable.id})`,
      ),
    )
    .returning({ id: venueTable.id });
  if (deleted.length > 0) return "deleted";

  const [stillThere] = await db
    .select({ id: venueTable.id })
    .from(venueTable)
    .where(and(eq(venueTable.id, tableId), eq(venueTable.venueId, venueId)));
  return stillThere ? "has-teams" : "not-found";
}
