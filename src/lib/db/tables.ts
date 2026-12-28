import { asc, eq } from "drizzle-orm";
import { generateToken } from "@/lib/auth/token";
import { db } from "./index";
import { venue, venueLogo, venueTable } from "./schema";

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
