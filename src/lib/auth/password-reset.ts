import { and, eq, gt, lt, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { passwordResetToken, session, staffUser } from "@/lib/db/schema";
import { sendBrandedMail } from "@/lib/mail/template";
import { generateToken, hashToken } from "./token";

// Short, because the link lets someone choose a new password
const TOKEN_MINUTES = 60;

async function createResetToken(staffUserId: string) {
  // Only the newest link works, and expired links are cleaned up
  await db
    .delete(passwordResetToken)
    .where(
      or(
        eq(passwordResetToken.staffUserId, staffUserId),
        lt(passwordResetToken.expiresAt, new Date()),
      ),
    );

  const token = generateToken();
  await db.insert(passwordResetToken).values({
    tokenHash: hashToken(token),
    staffUserId,
    expiresAt: new Date(Date.now() + TOKEN_MINUTES * 60 * 1000),
  });
  return token;
}

export async function sendPasswordResetMail(user: { id: string; email: string }) {
  const token = await createResetToken(user.id);
  const link = `${process.env.APP_URL}/reset?token=${token}`;
  await sendBrandedMail({
    to: user.email,
    subject: "Nulstil din adgangskode til Tablefly Quiz",
    heading: "Vælg en ny adgangskode",
    paragraphs: [
      "Hej",
      `Tryk på knappen for at vælge en ny adgangskode. Linket gælder i ${TOKEN_MINUTES} minutter.`,
    ],
    button: { label: "Vælg ny adgangskode", url: link },
    small:
      "Har du ikke bedt om det, kan du ignorere denne mail. Din adgangskode er ikke ændret.",
  });
}

// The page only shows the form if the link is still valid
export async function isResetTokenValid(token: string) {
  const [row] = await db
    .select({ id: passwordResetToken.id })
    .from(passwordResetToken)
    .where(
      and(
        eq(passwordResetToken.tokenHash, hashToken(token)),
        gt(passwordResetToken.expiresAt, sql`(now() at time zone 'utc')`),
      ),
    );
  return Boolean(row);
}

// Using the link, changing the password and ending all sessions happen together, and a
// link works once. Someone who got into the account with the old password is logged out.
export async function resetPassword(token: string, passwordHash: string) {
  return db.transaction(async (tx) => {
    const [used] = await tx
      .delete(passwordResetToken)
      .where(
        and(
          eq(passwordResetToken.tokenHash, hashToken(token)),
          gt(passwordResetToken.expiresAt, sql`(now() at time zone 'utc')`),
        ),
      )
      .returning();
    if (!used) return false;

    await tx
      .update(staffUser)
      .set({ passwordHash })
      .where(eq(staffUser.id, used.staffUserId));
    await tx.delete(session).where(eq(session.staffUserId, used.staffUserId));
    return true;
  });
}
