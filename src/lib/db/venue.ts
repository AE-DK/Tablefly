import { and, eq, inArray, isNull } from "drizzle-orm";
import type { DesignId } from "@/lib/designs";
import { db } from "./index";
import {
  answer,
  emailVerificationToken,
  quiz,
  quizNight,
  session,
  staffUser,
  team,
  venue,
  venueLogo,
  venueTable,
} from "./schema";

export async function setVenueDesign(venueId: string, design: DesignId) {
  await db.update(venue).set({ design }).where(eq(venue.id, venueId));
}

// "Skip" must not overwrite a design the venue has already chosen
export async function setDesignIfUnset(venueId: string, design: DesignId) {
  await db
    .update(venue)
    .set({ design })
    .where(and(eq(venue.id, venueId), isNull(venue.design)));
}

export async function setVenueLogo(
  venueId: string,
  contentType: string,
  data: Buffer,
) {
  await db
    .insert(venueLogo)
    .values({ venueId, contentType, data })
    .onConflictDoUpdate({
      target: venueLogo.venueId,
      set: { contentType, data, updatedAt: new Date() },
    });
}

export async function removeVenueLogo(venueId: string) {
  await db.delete(venueLogo).where(eq(venueLogo.venueId, venueId));
}

export async function findVenueLogo(venueId: string) {
  const [row] = await db
    .select({
      contentType: venueLogo.contentType,
      data: venueLogo.data,
      updatedAt: venueLogo.updatedAt,
    })
    .from(venueLogo)
    .where(eq(venueLogo.venueId, venueId));
  return row;
}

// Only the timestamp, never the image: pages use it to know whether there is a logo
// and to put a version in the image address (see decision 25)
export async function findLogoVersion(venueId: string) {
  const [row] = await db
    .select({ updatedAt: venueLogo.updatedAt })
    .from(venueLogo)
    .where(eq(venueLogo.venueId, venueId));
  return row?.updatedAt.getTime();
}

export async function setVenueName(venueId: string, name: string) {
  await db.update(venue).set({ name }).where(eq(venue.id, venueId));
}

// Deletes the venue and everything that belongs to it, in one transaction, so a failure
// part-way leaves nothing half deleted. The order follows the foreign keys: answers and
// teams first, then quiz nights and quizzes (questions and options follow their quiz),
// then tables, then the quizmasters with their sessions, and last the venue itself.
// The logo and invitations follow the venue (ON DELETE CASCADE).
export async function deleteVenue(venueId: string) {
  await db.transaction(async (tx) => {
    const nights = tx
      .select({ id: quizNight.id })
      .from(quizNight)
      .where(eq(quizNight.venueId, venueId));
    const teams = tx
      .select({ id: team.id })
      .from(team)
      .where(inArray(team.quizNightId, nights));
    const staff = tx
      .select({ id: staffUser.id })
      .from(staffUser)
      .where(eq(staffUser.venueId, venueId));

    await tx.delete(answer).where(inArray(answer.teamId, teams));
    await tx.delete(team).where(inArray(team.quizNightId, nights));
    await tx.delete(quizNight).where(eq(quizNight.venueId, venueId));
    await tx.delete(quiz).where(eq(quiz.venueId, venueId));
    await tx.delete(venueTable).where(eq(venueTable.venueId, venueId));
    await tx.delete(session).where(inArray(session.staffUserId, staff));
    await tx
      .delete(emailVerificationToken)
      .where(inArray(emailVerificationToken.staffUserId, staff));
    await tx.delete(staffUser).where(eq(staffUser.venueId, venueId));
    await tx.delete(venue).where(eq(venue.id, venueId));
  });
}
