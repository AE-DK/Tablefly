"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { saveVenueName } from "./actions";

export function VenueNameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(saveVenueName, undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      {state && "saved" in state && <Notice tone="info">Navnet er gemt.</Notice>}
      <Field
        label="Navn"
        name="name"
        defaultValue={name}
        maxLength={100}
        required
        error={state && "error" in state ? state.error : undefined}
      />
      <Button disabled={pending}>{pending ? "Gemmer..." : "Gem navn"}</Button>
    </form>
  );
}
