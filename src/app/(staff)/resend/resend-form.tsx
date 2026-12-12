"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { resendActivation } from "../actions";

export function ResendForm() {
  const [state, action, pending] = useActionState(resendActivation, undefined);

  if (state?.sent) {
    return (
      <Notice tone="info">
        Hvis e-mailen har en konto, har vi sendt en mail til den. Tjek også
        spam.
      </Notice>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
      />
      <Button disabled={pending} className="mt-2">
        {pending ? "Sender..." : "Send mail"}
      </Button>
    </form>
  );
}
