"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { TextLink } from "@/components/text-link";
import { chooseNewPassword } from "../actions";

// The password changes on a button click (POST) and not when the page opens, because
// mail programs sometimes open links automatically
export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(chooseNewPassword, undefined);

  if (state && "done" in state) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="info">
          Din adgangskode er ændret. Du er logget ud overalt.
        </Notice>
        <p className="text-sm">
          <TextLink href="/login">Log ind</TextLink>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      {state && "error" in state && <Notice tone="error">{state.error}</Notice>}
      <Field
        label="Ny adgangskode"
        name="password"
        type="password"
        autoComplete="new-password"
        required
      />
      <Button disabled={pending} className="mt-2">
        {pending ? "Gemmer..." : "Gem adgangskode"}
      </Button>
    </form>
  );
}
