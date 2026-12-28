import { and, eq, gt, lt, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { emailChangeToken, staffUser } from "@/lib/db/schema";
import { sendBrandedMail } from "@/lib/mail/template";
import { generateToken, hashToken } from "./token";

const TOKEN_HOURS = 24;

async function createChangeToken(staffUserId: string, newEmail: string) {
  // Only the newest request counts, and expired ones are cleaned up
  await db
    .delete(emailChangeToken)
    .where(
      or(
        eq(emailChangeToken.staffUserId, staffUserId),
        lt(emailChangeToken.expiresAt, new Date()),
      ),
    );

  const token = generateToken();
  await db.insert(emailChangeToken).values({
    tokenHash: hashToken(token),
    staffUserId,
    newEmail,
    expiresAt: new Date(Date.now() + TOKEN_HOURS * 60 * 60 * 1000),
  });
  return token;
}

// The link goes to the NEW address, so only its owner can confirm. The old address is told,
// so the real owner notices if someone else asked for the change.
export async function sendEmailChangeMails(
  user: { id: string; email: string },
  newEmail: string,
) {
  const token = await createChangeToken(user.id, newEmail);
  const link = `${process.env.APP_URL}/confirm-email?token=${token}`;
  await sendBrandedMail({
    to: newEmail,
    subject: "Bekræft din nye e-mail til Tablefly Quiz",
    heading: "Bekræft din nye e-mail",
    paragraphs: [
      "Hej",
      `Tryk på knappen for at bruge denne e-mail til din Tablefly Quiz-konto. Linket gælder i ${TOKEN_HOURS} timer.`,
    ],
    button: { label: "Bekræft e-mail", url: link },
    small: "Har du ikke bedt om det, kan du ignorere denne mail.",
  });
  await sendBrandedMail({
    to: user.email,
    subject: "Der er bedt om at skifte e-mail på din Tablefly Quiz-konto",
    heading: "Der er bedt om at skifte din e-mail",
    paragraphs: [
      "Hej",
      `Der er bedt om at skifte e-mailen på din konto til ${newEmail}. Din nuværende e-mail gælder, indtil den nye er bekræftet.`,
      "Har du ikke selv gjort det, så skift din adgangskode med det samme.",
    ],
  });
}

export async function isChangeTokenValid(token: string) {
  const [row] = await db
    .select({ newEmail: emailChangeToken.newEmail })
    .from(emailChangeToken)
    .where(
      and(
        eq(emailChangeToken.tokenHash, hashToken(token)),
        gt(emailChangeToken.expiresAt, sql`(now() at time zone 'utc')`),
      ),
    );
  return row?.newEmail;
}

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "cause" in error &&
    (error.cause as { code?: string } | undefined)?.code === "23505"
  );
}

// Using the link and changing the e-mail happen together, and a link works once. The new
// address counts as confirmed, because the link only went there.
export async function confirmEmailChange(token: string) {
  try {
    return await db.transaction(async (tx) => {
      const [used] = await tx
        .delete(emailChangeToken)
        .where(
          and(
            eq(emailChangeToken.tokenHash, hashToken(token)),
            gt(emailChangeToken.expiresAt, sql`(now() at time zone 'utc')`),
          ),
        )
        .returning();
      if (!used) return false;

      await tx
        .update(staffUser)
        .set({ email: used.newEmail, emailVerifiedAt: new Date() })
        .where(eq(staffUser.id, used.staffUserId));
      return true;
    });
  } catch (error) {
    // Someone else got an account with this address after the request was made
    if (isUniqueViolation(error)) return false;
    throw error;
  }
}
