"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/button";
import { ConfirmForm } from "@/components/confirm-form";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { deleteTableAction, renameTableAction } from "./actions";

export function TableRow({ id, name }: { id: string; name: string }) {
  const [editing, setEditing] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const [state, rename, pending] = useActionState(renameTableAction, undefined);

  async function handleDelete(formData: FormData) {
    const result = await deleteTableAction(formData);
    setDeleteError("error" in result ? result.error : undefined);
  }

  return (
    <li className="flex flex-col gap-2 px-3 py-2.5">
      {editing ? (
        <form action={rename} className="flex flex-col gap-2">
          <input type="hidden" name="id" value={id} />
          <Field
            label="Nyt navn"
            name="name"
            defaultValue={name}
            maxLength={40}
            required
            error={state && "error" in state ? state.error : undefined}
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Gemmer..." : "Gem"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditing(false)}
            >
              Annuller
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto">{name}</span>
          <Button type="button" variant="secondary" onClick={() => setEditing(true)}>
            Omdøb
          </Button>
          <ConfirmForm action={handleDelete} label="Slet" confirmLabel="Ja, slet">
            <input type="hidden" name="id" value={id} />
          </ConfirmForm>
        </div>
      )}
      {deleteError && <Notice tone="error">{deleteError}</Notice>}
    </li>
  );
}
