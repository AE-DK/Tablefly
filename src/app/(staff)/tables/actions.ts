"use server";

import { revalidatePath } from "next/cache";
import { requireStaffUser } from "@/lib/auth/session";
import { createTable } from "@/lib/db/tables";

export type CreateTableState = { error?: string; created?: boolean } | undefined;

export async function addTable(
  _prev: CreateTableState,
  formData: FormData,
): Promise<CreateTableState> {
  // The venue comes from the logged-in user, never from the form (N4)
  const user = await requireStaffUser();

  const raw = formData.get("name");
  const name = typeof raw === "string" ? raw.trim() : "";
  if (name.length < 1 || name.length > 40) {
    return { error: "Skriv et navn på 1-40 tegn, fx Bord 1." };
  }

  const created = await createTable(user.venueId, name);
  if (!created) return { error: "Du har allerede et bord med det navn." };

  revalidatePath("/tables");
  return { created: true };
}
