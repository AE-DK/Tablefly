"use server";

import { redirect } from "next/navigation";
import {
  hashPassword,
  verifyAgainstDummy,
  verifyPassword,
} from "@/lib/auth/password";
import { isValidEmail } from "@/lib/auth/email";
import { confirmEmailChange } from "@/lib/auth/email-change";
import { acceptInvitation } from "@/lib/auth/invitation";
import {
  resetPassword,
  sendPasswordResetMail,
} from "@/lib/auth/password-reset";
import { clearAttempts, tooManyAttempts } from "@/lib/auth/rate-limit";
import {
  createSession,
  deleteSession,
  redirectIfLoggedIn,
} from "@/lib/auth/session";
import {
  activateAccount,
  sendActivationMail,
  sendMailToExistingUser,
} from "@/lib/auth/verification";
import {
  createVenueWithStaffUser,
  findStaffUserByEmail,
} from "@/lib/db/staff";

export type SignupState =
  | {
      sent?: boolean;
      errors?: { venueName?: string; email?: string; password?: string };
    }
  | undefined;

export type LoginState =
  | { message: string; needsActivation?: boolean }
  | undefined;

export type ResendState = { sent: boolean } | undefined;
export type ActivateState = { activated: boolean } | undefined;
export type AcceptInviteState = { error: string } | undefined;
export type ForgotState = { sent: boolean } | undefined;
export type ResetState = { error: string } | { done: true } | undefined;

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

function readText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

// A mail that fails to send must not change what the page answers, so we only log it
async function trySend(send: () => Promise<void>) {
  try {
    await send();
  } catch (error) {
    console.error("Could not send mail", error);
  }
}

// Sends a mail to an e-mail that already has an account. Limited per e-mail,
// so nobody can use us to flood someone's inbox.
async function mailExistingUser(user: {
  id: string;
  email: string;
  emailVerifiedAt: Date | null;
}) {
  if (tooManyAttempts(`mail:${user.email}`, 3, ONE_HOUR)) return;
  await trySend(() => sendMailToExistingUser(user));
}

export async function signup(
  _state: SignupState,
  formData: FormData,
): Promise<SignupState> {
  // A direct call to the action while logged in must not log in as someone else
  await redirectIfLoggedIn();
  const venueName = readText(formData, "venueName").trim();
  const email = readText(formData, "email").trim().toLowerCase();
  const password = readText(formData, "password");

  const errors: { venueName?: string; email?: string; password?: string } = {};
  if (venueName.length < 2 || venueName.length > 100) {
    errors.venueName = "Navnet skal være mellem 2 og 100 tegn.";
  }
  if (!isValidEmail(email)) {
    errors.email = "Skriv en gyldig e-mail.";
  }
  // The upper limit stops someone from sending huge passwords to the hasher
  if (password.length < 8 || password.length > 200) {
    errors.password = "Adgangskoden skal være mellem 8 og 200 tegn.";
  }
  if (Object.keys(errors).length > 0) return { errors };

  // Hash in both cases, so the request takes equally long whether the e-mail exists or not
  const passwordHash = await hashPassword(password);
  const existing = await findStaffUserByEmail(email);

  if (existing) {
    await mailExistingUser(existing);
  } else {
    const user = await createVenueWithStaffUser({ venueName, email, passwordHash });
    await trySend(() => sendActivationMail(user));
  }

  // Same answer in both cases
  return { sent: true };
}

export async function login(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  // A direct call to the action while logged in must not log in as someone else
  await redirectIfLoggedIn();
  const email = readText(formData, "email").trim().toLowerCase();
  const password = readText(formData, "password");

  if (tooManyAttempts(`login:${email}`, 5, FIFTEEN_MINUTES)) {
    return { message: "For mange forsøg. Prøv igen om lidt." };
  }

  const user = await findStaffUserByEmail(email);
  // Check a dummy hash for unknown e-mails, so the answer takes equally long
  const passwordOk = user
    ? await verifyPassword(user.passwordHash, password)
    : await verifyAgainstDummy(password);

  // Same message for unknown e-mail and wrong password, so nobody can probe for accounts
  if (!user || !passwordOk) {
    return { message: "Forkert e-mail eller adgangskode." };
  }

  // Only someone who knows the password gets to hear that the account is not active
  if (!user.emailVerifiedAt) {
    return {
      message: "Du skal aktivere din konto. Tjek din mail.",
      needsActivation: true,
    };
  }

  clearAttempts(`login:${email}`);
  await createSession(user.id);
  redirect("/overview");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

export async function resendActivation(
  _state: ResendState,
  formData: FormData,
): Promise<ResendState> {
  const email = readText(formData, "email").trim().toLowerCase();

  if (isValidEmail(email)) {
    const user = await findStaffUserByEmail(email);
    if (user) await mailExistingUser(user);
  }

  // Same answer whether the e-mail exists or not
  return { sent: true };
}

export async function activate(
  _state: ActivateState,
  formData: FormData,
): Promise<ActivateState> {
  const token = readText(formData, "token");
  return { activated: await activateAccount(token) };
}

export async function acceptInvite(
  _state: AcceptInviteState,
  formData: FormData,
): Promise<AcceptInviteState> {
  const token = readText(formData, "token");
  const password = readText(formData, "password");

  // The upper limit stops someone from sending huge passwords to the hasher
  if (password.length < 8 || password.length > 200) {
    return { error: "Adgangskoden skal være mellem 8 og 200 tegn." };
  }

  const user = await acceptInvitation(token, await hashPassword(password));
  if (!user) {
    return {
      error:
        "Linket er ugyldigt eller udløbet, eller e-mailen har allerede en konto. Bed stedet om en ny invitation.",
    };
  }

  await createSession(user.id);
  redirect("/overview");
}

export async function requestPasswordReset(
  _state: ForgotState,
  formData: FormData,
): Promise<ForgotState> {
  const email = readText(formData, "email").trim().toLowerCase();

  if (isValidEmail(email)) {
    const user = await findStaffUserByEmail(email);
    // Only an activated account gets a link. Limited per e-mail, so nobody can use us
    // to flood someone's inbox.
    if (
      user?.emailVerifiedAt &&
      !tooManyAttempts(`reset:${user.email}`, 3, ONE_HOUR)
    ) {
      await trySend(() => sendPasswordResetMail(user));
    }
  }

  // Same answer whether the e-mail exists or not
  return { sent: true };
}

export async function chooseNewPassword(
  _state: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const token = readText(formData, "token");
  const password = readText(formData, "password");

  // The upper limit stops someone from sending huge passwords to the hasher
  if (password.length < 8 || password.length > 200) {
    return { error: "Adgangskoden skal være mellem 8 og 200 tegn." };
  }

  if (!(await resetPassword(token, await hashPassword(password)))) {
    return { error: "Linket er ugyldigt eller udløbet. Bed om et nyt link." };
  }
  return { done: true };
}

export async function confirmNewEmail(
  _state: ActivateState,
  formData: FormData,
): Promise<ActivateState> {
  return { activated: await confirmEmailChange(readText(formData, "token")) };
}
