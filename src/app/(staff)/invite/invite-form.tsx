"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { acceptInvite } from "../actions";

// The account is created on a button click (POST) and not when the page opens, because
// mail programs sometimes open links automatically
export function InviteForm({
  token,
  email,
  venueName,
}: {
  token: string;
  email: string;
  venueName: string;
}) {
  const [state, action, pending] = useActionState(acceptInvite, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {venueName} har givet dig adgang til at lave og styre quizzer. Vælg en
        adgangskode til {email}.
      </p>
      <input type="hidden" name="token" value={token} />
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        label="Adgangskode"
        name="password"
        type="password"
        autoComplete="new-password"
        required
      />
      <Button disabled={pending} className="mt-2">
        {pending ? "Opretter..." : "Opret min konto"}
      </Button>
    </form>
  );
}
