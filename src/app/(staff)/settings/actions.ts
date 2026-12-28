"use server";

import { revalidatePath } from "next/cache";
import { requireStaffUser } from "@/lib/auth/session";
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
