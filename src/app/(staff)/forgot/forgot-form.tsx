"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { requestPasswordReset } from "../actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState(
    requestPasswordReset,
    undefined,
  );

  if (state?.sent) {
    return (
      <Notice tone="info">
        Hvis e-mailen har en aktiv konto, har vi sendt et link til at vælge en
        ny adgangskode. Tjek også spam.
      </Notice>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Skriv din e-mail, så sender vi et link til at vælge en ny adgangskode.
      </p>
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
      />
      <Button disabled={pending} className="mt-2">
        {pending ? "Sender..." : "Send link"}
      </Button>
    </form>
  );
}
