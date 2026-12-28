"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { requestEmailChange } from "./actions";

export function EmailForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState(requestEmailChange, undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-sm text-muted">Din e-mail er {current}.</p>
      {state && "error" in state && <Notice tone="error">{state.error}</Notice>}
      {state && "sent" in state && (
        <Notice tone="info">
          Hvis adressen er ledig, har vi sendt et link til den. Din nuværende
          e-mail gælder, indtil du har bekræftet den nye.
        </Notice>
      )}
      <Field
        label="Ny e-mail"
        name="email"
        type="email"
        autoComplete="off"
        required
      />
      <Field
        label="Din adgangskode"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      <Button disabled={pending}>{pending ? "Sender..." : "Skift e-mail"}</Button>
    </form>
  );
}
