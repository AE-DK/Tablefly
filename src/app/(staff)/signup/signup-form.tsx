"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { TextLink } from "@/components/text-link";
import { signup } from "../actions";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);

  if (state?.sent) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="info">
          Vi har sendt en mail til dig. Følg linket i mailen for at aktivere
          kontoen.
        </Notice>
        <p className="text-sm text-muted">
          Fik du ikke en mail? <TextLink href="/resend">Send den igen</TextLink>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="Stedets navn"
        name="venueName"
        autoComplete="organization"
        required
        error={state?.errors?.venueName}
      />
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={state?.errors?.email}
      />
      <Field
        label="Adgangskode"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        error={state?.errors?.password}
      />
      <Button disabled={pending} className="mt-2">
        {pending ? "Opretter..." : "Opret konto"}
      </Button>
    </form>
  );
}
