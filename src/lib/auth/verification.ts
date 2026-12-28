import { and, eq, gt, lt, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { emailVerificationToken, staffUser } from "@/lib/db/schema";
import { sendBrandedMail } from "@/lib/mail/template";
import { generateToken, hashToken } from "./token";

const TOKEN_HOURS = 24;

async function createVerificationToken(staffUserId: string) {
  // Only the newest link works, and expired links are cleaned up
  await db
    .delete(emailVerificationToken)
    .where(
      or(
        eq(emailVerificationToken.staffUserId, staffUserId),
        lt(emailVerificationToken.expiresAt, new Date()),
      ),
    );

  const token = generateToken();
  await db.insert(emailVerificationToken).values({
    tokenHash: hashToken(token),
    staffUserId,
    expiresAt: new Date(Date.now() + TOKEN_HOURS * 60 * 60 * 1000),
  });
  return token;
}

export async function sendActivationMail(user: { id: string; email: string }) {
  const token = await createVerificationToken(user.id);
  const link = `${process.env.APP_URL}/activate?token=${token}`;
  await sendBrandedMail({
    to: user.email,
    subject: "Aktivér din Tablefly Quiz-konto",
    heading: "Aktivér din konto",
    paragraphs: [
      "Hej",
      `Tryk på knappen for at aktivere din konto. Linket gælder i ${TOKEN_HOURS} timer.`,
    ],
    button: { label: "Aktivér konto", url: link },
    small: "Har du ikke oprettet en konto hos Tablefly Quiz, kan du ignorere denne mail.",
  });
}

async function sendAlreadyRegisteredMail(email: string) {
  await sendBrandedMail({
    to: email,
    subject: "Du har allerede en Tablefly Quiz-konto",
    heading: "Du har allerede en konto",
    paragraphs: [
      "Hej",
      "Nogen forsøgte at oprette en konto med denne e-mail, men du har allerede en.",
    ],
    button: { label: "Log ind", url: `${process.env.APP_URL}/login` },
    small: "Har du ikke selv gjort det, kan du ignorere denne mail.",
  });
}

// Used when the e-mail already has an account: the user gets a mail either way,
// so the page can give the same answer for every e-mail
export async function sendMailToExistingUser(user: {
  id: string;
  email: string;
  emailVerifiedAt: Date | null;
}) {
  if (user.emailVerifiedAt) await sendAlreadyRegisteredMail(user.email);
  else await sendActivationMail(user);
}

// Deleting the token and activating the account happen together, and a token
// can only be used once
export async function activateAccount(token: string) {
  return db.transaction(async (tx) => {
    const [used] = await tx
      .delete(emailVerificationToken)
      .where(
        and(
          eq(emailVerificationToken.tokenHash, hashToken(token)),
          gt(emailVerificationToken.expiresAt, new Date()),
        ),
      )
      .returning();
    if (!used) return false;

    await tx
      .update(staffUser)
      .set({ emailVerifiedAt: new Date() })
      .where(eq(staffUser.id, used.staffUserId));
    return true;
  });
}
