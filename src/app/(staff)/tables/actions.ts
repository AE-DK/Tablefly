"use server";

import { revalidatePath } from "next/cache";
import { requireStaffUser } from "@/lib/auth/session";
import { deleteTable, renameTable, createTable } from "@/lib/db/tables";
import { isUuid } from "@/lib/quiz/is-uuid";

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

export type RenameTableState = { error: string } | { renamed: true } | undefined;

export async function renameTableAction(
  _prev: RenameTableState,
  formData: FormData,
): Promise<RenameTableState> {
  const user = await requireStaffUser();

  const id = formData.get("id");
  const raw = formData.get("name");
  const name = typeof raw === "string" ? raw.trim() : "";
  if (typeof id !== "string" || !isUuid(id)) return { error: "Bordet findes ikke." };
  if (name.length < 1 || name.length > 40) {
    return { error: "Skriv et navn på 1-40 tegn, fx Bord 1." };
  }

  const result = await renameTable(user.venueId, id, name);
  if (result === "exists") return { error: "Du har allerede et bord med det navn." };
  if (result === "not-found") return { error: "Bordet findes ikke." };

  revalidatePath("/tables");
  return { renamed: true };
}

export type DeleteTableState = { error: string } | { deleted: true };

export async function deleteTableAction(formData: FormData): Promise<DeleteTableState> {
  const user = await requireStaffUser();

  const id = formData.get("id");
  if (typeof id !== "string" || !isUuid(id)) return { error: "Bordet findes ikke." };

  const result = await deleteTable(user.venueId, id);
  if (result === "has-teams") {
    return {
      error:
        "Bordet har haft hold til en quizaften og kan ikke slettes. Omdøb det i stedet.",
    };
  }
  revalidatePath("/tables");
  return { deleted: true };
}
