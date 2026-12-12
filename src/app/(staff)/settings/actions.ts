"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaffUser } from "@/lib/auth/session";
import { setDesignIfUnset, setVenueDesign } from "@/lib/db/venue";
import { DEFAULT_DESIGN, isDesignId } from "@/lib/designs";

export type SaveDesignState = { error: string } | undefined;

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
  redirect("/overview");
}

// "Spring over" on the first visit: the venue keeps the default design
export async function skipDesign() {
  const user = await requireStaffUser();
  await setDesignIfUnset(user.venueId, DEFAULT_DESIGN);
  revalidatePath("/", "layout");
  redirect("/overview");
}
