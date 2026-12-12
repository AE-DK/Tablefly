import { eq } from "drizzle-orm";
import { db } from "./index";
import { staffUser, venue } from "./schema";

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
