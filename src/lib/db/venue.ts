import { and, eq, isNull } from "drizzle-orm";
import type { DesignId } from "@/lib/designs";
import { db } from "./index";
import { venue, venueLogo } from "./schema";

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
