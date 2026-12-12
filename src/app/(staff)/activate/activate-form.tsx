"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { TextLink } from "@/components/text-link";
import { activate } from "../actions";

// Activation happens on a button click (POST) and not when the page opens,
// because mail programs sometimes open links automatically
export function ActivateForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(activate, undefined);

  if (state?.activated) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="info">Din konto er aktiveret.</Notice>
        <p className="text-sm">
          <TextLink href="/login">Log ind</TextLink>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      {state?.activated === false && (
        <Notice tone="error">
          Linket er ugyldigt eller udløbet.{" "}
          <TextLink href="/resend">Få et nyt link</TextLink>
        </Notice>
      )}
      <Button disabled={pending}>
        {pending ? "Aktiverer..." : "Aktivér konto"}
      </Button>
    </form>
  );
}
