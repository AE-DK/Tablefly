import { and, eq, gt, lt, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { staffInvitation, staffUser, venue } from "@/lib/db/schema";
import { sendMail } from "@/lib/mail";
import { generateToken, hashToken } from "./token";

const INVITATION_DAYS = 7;

// One open invitation per venue and e-mail: a new one replaces the old link.
// Expired invitations are cleaned up at the same time.
export async function createInvitation(venueId: string, email: string) {
  await db
    .delete(staffInvitation)
    .where(
      or(
        and(
          eq(staffInvitation.venueId, venueId),
          eq(staffInvitation.email, email),
        ),
        lt(staffInvitation.expiresAt, new Date()),
      ),
    );

  const token = generateToken();
  await db.insert(staffInvitation).values({
    venueId,
    email,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + INVITATION_DAYS * 24 * 60 * 60 * 1000),
  });
  return token;
}

export async function sendInvitationMail(input: {
  email: string;
  venueName: string;
  token: string;
}) {
  const link = `${process.env.APP_URL}/invite?token=${input.token}`;
  await sendMail({
    to: input.email,
    subject: `${input.venueName} har inviteret dig til Tablefly Quiz`,
    text: `Hej\n\n${input.venueName} har givet dig adgang til at lave og styre quizzer på Tablefly Quiz. Følg linket og vælg en adgangskode (gælder i ${INVITATION_DAYS} dage):\n${link}\n\nKender du ikke ${input.venueName}, kan du ignorere denne mail.`,
  });
}

// The page shows who is invited and to which venue. Only someone who holds the link
// (which went to that e-mail) can ask.
export async function findInvitation(token: string) {
  const [row] = await db
    .select({ email: staffInvitation.email, venueName: venue.name })
    .from(staffInvitation)
    .innerJoin(venue, eq(staffInvitation.venueId, venue.id))
    .where(
      and(
        eq(staffInvitation.tokenHash, hashToken(token)),
        gt(staffInvitation.expiresAt, sql`(now() at time zone 'utc')`),
      ),
    );
  return row;
}

// Using the link and creating the account happen together, and a link works once. The
// e-mail counts as confirmed, because the link only went to that address.
export async function acceptInvitation(token: string, passwordHash: string) {
  return db.transaction(async (tx) => {
    const [used] = await tx
      .delete(staffInvitation)
      .where(
        and(
          eq(staffInvitation.tokenHash, hashToken(token)),
          gt(staffInvitation.expiresAt, sql`(now() at time zone 'utc')`),
        ),
      )
      .returning();
    if (!used) return undefined;

    // Does nothing if the e-mail got an account in the meantime
    const [user] = await tx
      .insert(staffUser)
      .values({
        venueId: used.venueId,
        email: used.email,
        passwordHash,
        emailVerifiedAt: new Date(),
      })
      .onConflictDoNothing()
      .returning();
    return user;
  });
}
