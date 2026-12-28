import { and, asc, eq, gt, sql } from "drizzle-orm";
import { db } from "./index";
import { staffInvitation, staffUser, venue } from "./schema";

export async function findStaffUserByEmail(email: string) {
  const [user] = await db
    .select()
    .from(staffUser)
    .where(eq(staffUser.email, email));
  return user;
}

// A venue and its first staff user are created together or not at all
export async function createVenueWithStaffUser(input: {
  venueName: string;
  email: string;
  passwordHash: string;
}) {
  return db.transaction(async (tx) => {
    const [newVenue] = await tx
      .insert(venue)
      .values({ name: input.venueName })
      .returning();
    const [newUser] = await tx
      .insert(staffUser)
      .values({
        venueId: newVenue.id,
        email: input.email,
        passwordHash: input.passwordHash,
      })
      .returning();
    return newUser;
  });
}

export function listStaffUsers(venueId: string) {
  return db
    .select({ id: staffUser.id, email: staffUser.email })
    .from(staffUser)
    .where(eq(staffUser.venueId, venueId))
    .orderBy(asc(staffUser.createdAt));
}

// The database reads the clock, not JavaScript (see getCurrentStaffUser): Next refuses
// new Date() in a page that is rendered ahead of time. expires_at is stored as UTC.
export function listPendingInvitations(venueId: string) {
  return db
    .select({ id: staffInvitation.id, email: staffInvitation.email })
    .from(staffInvitation)
    .where(
      and(
        eq(staffInvitation.venueId, venueId),
        gt(staffInvitation.expiresAt, sql`(now() at time zone 'utc')`),
      ),
    )
    .orderBy(asc(staffInvitation.createdAt));
}

export async function setPasswordHash(staffUserId: string, passwordHash: string) {
  await db.update(staffUser).set({ passwordHash }).where(eq(staffUser.id, staffUserId));
}
