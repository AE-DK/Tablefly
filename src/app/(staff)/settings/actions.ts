"use server";

import { revalidatePath } from "next/cache";
import { isValidEmail } from "@/lib/auth/email";
import { createInvitation, sendInvitationMail } from "@/lib/auth/invitation";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { clearAttempts, tooManyAttempts } from "@/lib/auth/rate-limit";
import { deleteOtherSessions, requireStaffUser } from "@/lib/auth/session";
import { findStaffUserByEmail, setPasswordHash } from "@/lib/db/staff";
import {
  removeVenueLogo,
  setDesignIfUnset,
  setVenueDesign,
  setVenueLogo,
} from "@/lib/db/venue";
import { DEFAULT_DESIGN, isDesignId } from "@/lib/designs";
import { parseLogo } from "@/lib/logo";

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
  // The layout puts the design on every staff page, so it must be rendered again
  revalidatePath("/", "layout");
  return { saved: true };
}

// "Spring over" on the first visit: the venue keeps the default design
export async function skipDesign(): Promise<SaveDesignState> {
  const user = await requireStaffUser();
  await setDesignIfUnset(user.venueId, DEFAULT_DESIGN);
  revalidatePath("/", "layout");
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

  // The invitation is saved either way, so the list on the page looks the same whether
  // the e-mail already has an account or not. An e-mail with an account (here or at
  // another venue) gets no mail: one account belongs to one venue.
  const token = await createInvitation(user.venueId, email);
  const existing = await findStaffUserByEmail(email);
  if (!existing) {
    try {
      await sendInvitationMail({ email, venueName: user.venueName, token });
    } catch (error) {
      console.error("Could not send mail", error);
    }
  }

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
