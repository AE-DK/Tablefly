"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { addTable } from "./actions";

export function TableForm() {
  const [state, action, pending] = useActionState(addTable, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="Nyt bord"
        name="name"
        placeholder="Bord 1"
        maxLength={40}
        required
        error={state?.error}
      />
      <Button disabled={pending}>{pending ? "Opretter..." : "Opret bord"}</Button>
    </form>
  );
}
