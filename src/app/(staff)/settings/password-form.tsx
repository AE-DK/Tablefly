"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { changePassword } from "./actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      {state && "error" in state && <Notice tone="error">{state.error}</Notice>}
      {state && "saved" in state && (
        <Notice tone="info">
          Adgangskoden er ændret. Andre enheder er logget ud.
        </Notice>
      )}
      <Field
        label="Nuværende adgangskode"
        name="current"
        type="password"
        autoComplete="current-password"
        required
      />
      <Field
        label="Ny adgangskode"
        name="next"
        type="password"
        autoComplete="new-password"
        required
      />
      <Button disabled={pending}>
        {pending ? "Gemmer..." : "Skift adgangskode"}
      </Button>
    </form>
  );
}
