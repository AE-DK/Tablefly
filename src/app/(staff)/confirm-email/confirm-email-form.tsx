"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { TextLink } from "@/components/text-link";
import { confirmNewEmail } from "../actions";

// The change happens on a button click (POST) and not when the page opens, because mail
// programs sometimes open links automatically
export function ConfirmEmailForm({
  token,
  newEmail,
}: {
  token: string;
  newEmail: string;
}) {
  const [state, action, pending] = useActionState(confirmNewEmail, undefined);

  if (state?.activated) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="info">
          Din e-mail er nu {newEmail}. Brug den, næste gang du logger ind.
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
      {state?.activated === false && (
        <Notice tone="error">
          Linket er ugyldigt, eller adressen er optaget. Prøv at skifte e-mail
          igen under Indstillinger.
        </Notice>
      )}
      <p className="text-sm text-muted">
        Brug {newEmail} som e-mail til din konto?
      </p>
      <Button disabled={pending}>
        {pending ? "Bekræfter..." : "Bekræft ny e-mail"}
      </Button>
    </form>
  );
}
