"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidEmail } from "@/lib/auth/email";
import { sendEmailChangeMails } from "@/lib/auth/email-change";
import { inviteByEmail } from "@/lib/auth/invitation";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { clearAttempts, tooManyAttempts } from "@/lib/auth/rate-limit";
import {
  deleteOtherSessions,
  deleteSession,
  requireStaffUser,
} from "@/lib/auth/session";
import {
  deleteInvitation,
  findInvitationEmail,
  removeStaffUser,
  setPasswordHash,
  findStaffUserByEmail,
} from "@/lib/db/staff";
import {
  deleteVenue,
  removeVenueLogo,
  setDesignIfUnset,
  setVenueDesign,
  setVenueLogo,
  setVenueName,
} from "@/lib/db/venue";
import { DEFAULT_DESIGN, isDesignId } from "@/lib/designs";
import { parseLogo } from "@/lib/logo";
import { isUuid } from "@/lib/quiz/is-uuid";

// The page sends the user on to the overview itself when it sees "saved" (see design-picker.tsx)
export type SaveDesignState = { error: string } | { saved: true } | undefined;

export async function saveDesign(
  _prev: SaveDesignState,
  formData: FormData,
): Promise<SaveDesignState> {
  // The venue comes from the logged-in user, never from the form (N4)
  const user = await requireStaffUser();

  const design = formData.get("design");
  if (!isDesignId(design)) return { error: "Det design findes ikke." };

  await setVenueDesign(user.venueId, design);
  // No revalidatePath here: the picker loads /overview afresh when it sees "saved", which
  // renders every page again. Revalidating would also swap this page for the settings
  // overview (the design is no longer unset) before the picker could do that.
  return { saved: true };
}

// "Spring over" on the first visit: the venue keeps the default design
export async function skipDesign(): Promise<SaveDesignState> {
  const user = await requireStaffUser();
  await setDesignIfUnset(user.venueId, DEFAULT_DESIGN);
  // No revalidatePath, for the same reason as in saveDesign
  return { saved: true };
}

export type LogoState = { error: string } | { saved: true } | undefined;

export async function saveLogo(
  _prev: LogoState,
  formData: FormData,
): Promise<LogoState> {
  // The venue comes from the logged-in user, never from the form (N4)
  const user = await requireStaffUser();

  const logo = await parseLogo(formData.get("logo"));
  if (!logo.ok) return { error: logo.error };

  await setVenueLogo(user.venueId, logo.contentType, logo.data);
  revalidatePath("/settings");
  return { saved: true };
}

export async function deleteLogo(): Promise<LogoState> {
  const user = await requireStaffUser();
  await removeVenueLogo(user.venueId);
  revalidatePath("/settings");
  return { saved: true };
}

export type InviteState = { error: string } | { sent: true } | undefined;

export async function inviteQuizmaster(
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  // The venue comes from the logged-in user, never from the form (N4)
  const user = await requireStaffUser();

  const value = formData.get("email");
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!isValidEmail(email)) return { error: "Skriv en gyldig e-mail." };

  // So nobody can use us to send a lot of mail
  if (tooManyAttempts(`invite:${user.venueId}`, 10, 60 * 60 * 1000)) {
    return { error: "For mange invitationer. Prøv igen om lidt." };
  }

  await inviteByEmail({ id: user.venueId, name: user.venueName }, email);
  revalidatePath("/settings");
  return { sent: true };
}

export type PasswordState = { error: string } | { saved: true } | undefined;

export async function changePassword(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const user = await requireStaffUser();

  const read = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const current = read("current");
  const next = read("next");

  // The upper limit stops someone from sending huge passwords to the hasher
  if (next.length < 8 || next.length > 200) {
    return { error: "Den nye adgangskode skal være mellem 8 og 200 tegn." };
  }

  // Someone at an unlocked computer must not be able to guess the current password
  const key = `pwchange:${user.id}`;
  if (tooManyAttempts(key, 5, 15 * 60 * 1000)) {
    return { error: "For mange forsøg. Prøv igen om lidt." };
  }

  const account = await findStaffUserByEmail(user.email);
  if (!account || !(await verifyPassword(account.passwordHash, current))) {
    return { error: "Den nuværende adgangskode er forkert." };
  }

  clearAttempts(key);
  await setPasswordHash(account.id, await hashPassword(next));
  // Other browsers may belong to someone else, so they are logged out. This one stays.
  await deleteOtherSessions(account.id);
  return { saved: true };
}

function readId(formData: FormData) {
  const value = formData.get("id");
  return typeof value === "string" && isUuid(value) ? value : undefined;
}

export async function removeQuizmaster(formData: FormData) {
  const user = await requireStaffUser();
  const id = readId(formData);
  // Not yourself: that also means the last quizmaster can never be removed
  if (id && id !== user.id) await removeStaffUser(user.venueId, id);
  revalidatePath("/settings");
}

export async function cancelInvitation(formData: FormData) {
  const user = await requireStaffUser();
  const id = readId(formData);
  if (id) await deleteInvitation(user.venueId, id);
  revalidatePath("/settings");
}

export async function resendInvitation(formData: FormData) {
  const user = await requireStaffUser();
  const id = readId(formData);
  const email = id ? await findInvitationEmail(user.venueId, id) : undefined;
  if (
    email &&
    !tooManyAttempts(`invite:${user.venueId}`, 10, 60 * 60 * 1000)
  ) {
    await inviteByEmail({ id: user.venueId, name: user.venueName }, email);
  }
  revalidatePath("/settings");
}

export type VenueNameState = { error: string } | { saved: true } | undefined;

export async function saveVenueName(
  _prev: VenueNameState,
  formData: FormData,
): Promise<VenueNameState> {
  // The venue comes from the logged-in user, never from the form (N4)
  const user = await requireStaffUser();

  const raw = formData.get("name");
  const name = typeof raw === "string" ? raw.trim() : "";
  if (name.length < 2 || name.length > 100) {
    return { error: "Navnet skal være mellem 2 og 100 tegn." };
  }

  await setVenueName(user.venueId, name);
  // The name is shown on every staff page and on the teams' phones
  revalidatePath("/", "layout");
  return { saved: true };
}

export type ChangeEmailState = { error: string } | { sent: true } | undefined;

export async function requestEmailChange(
  _prev: ChangeEmailState,
  formData: FormData,
): Promise<ChangeEmailState> {
  const user = await requireStaffUser();

  const read = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const newEmail = read("email").trim().toLowerCase();
  if (!isValidEmail(newEmail)) return { error: "Skriv en gyldig e-mail." };
  if (newEmail === user.email) return { error: "Det er allerede din e-mail." };

  // The password stops someone at an unlocked computer from taking over the account
  const key = `emailchange:${user.id}`;
  if (tooManyAttempts(key, 5, 15 * 60 * 1000)) {
    return { error: "For mange forsøg. Prøv igen om lidt." };
  }
  const account = await findStaffUserByEmail(user.email);
  if (!account || !(await verifyPassword(account.passwordHash, read("password")))) {
    return { error: "Adgangskoden er forkert." };
  }
  clearAttempts(key);

  // An address that already has an account gets no mail, and the answer is the same, so
  // nobody can use this form to find out who has an account
  const existing = await findStaffUserByEmail(newEmail);
  if (!existing) {
    try {
      await sendEmailChangeMails({ id: account.id, email: account.email }, newEmail);
    } catch (error) {
      console.error("Could not send mail", error);
    }
  }
  return { sent: true };
}

export type DeleteVenueState = { error: string } | undefined;

export async function deleteVenueAccount(
  _prev: DeleteVenueState,
  formData: FormData,
): Promise<DeleteVenueState> {
  // The venue comes from the logged-in user, never from the form (N4)
  const user = await requireStaffUser();

  if (formData.get("confirm") !== "yes") {
    return { error: "Du skal bekræfte, at det ikke kan fortrydes." };
  }

  // The password stops someone at an unlocked computer from deleting everything
  const key = `deletevenue:${user.id}`;
  if (tooManyAttempts(key, 5, 15 * 60 * 1000)) {
    return { error: "For mange forsøg. Prøv igen om lidt." };
  }
  const password = formData.get("password");
  const account = await findStaffUserByEmail(user.email);
  if (
    !account ||
    typeof password !== "string" ||
    !(await verifyPassword(account.passwordHash, password))
  ) {
    return { error: "Adgangskoden er forkert." };
  }
  clearAttempts(key);

  await deleteVenue(user.venueId);
  // The session rows are gone with the venue; this removes the cookie in the browser
  await deleteSession();
  redirect("/login");
}
