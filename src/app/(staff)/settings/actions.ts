"use server";

import { revalidatePath } from "next/cache";
import { isValidEmail } from "@/lib/auth/email";
import { createInvitation, sendInvitationMail } from "@/lib/auth/invitation";
import { tooManyAttempts } from "@/lib/auth/rate-limit";
import { requireStaffUser } from "@/lib/auth/session";
import { findStaffUserByEmail } from "@/lib/db/staff";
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
