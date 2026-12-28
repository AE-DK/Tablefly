"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { TextLink } from "@/components/text-link";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
      />
      <Field
        label="Adgangskode"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />

      {state?.message && <Notice tone="error">{state.message}</Notice>}
      {state?.needsActivation && (
        <p className="text-sm">
          <TextLink href="/resend">Send aktiveringsmailen igen</TextLink>
        </p>
      )}

      <Button disabled={pending} className="mt-2">
        {pending ? "Logger ind..." : "Log ind"}
      </Button>
      <p className="text-center text-sm">
        <TextLink href="/forgot">Glemt adgangskode?</TextLink>
      </p>
    </form>
  );
}
