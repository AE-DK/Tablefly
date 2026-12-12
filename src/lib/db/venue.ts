import { and, eq, isNull } from "drizzle-orm";
import type { DesignId } from "@/lib/designs";
import { db } from "./index";
import { venue } from "./schema";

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
