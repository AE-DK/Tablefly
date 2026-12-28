"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { inviteQuizmaster } from "./actions";

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteQuizmaster, undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      {state && "error" in state && <Notice tone="error">{state.error}</Notice>}
      {state && "sent" in state && (
        <Notice tone="info">
          Invitationen er sendt, hvis e-mailen ikke allerede har en konto.
        </Notice>
      )}
      <Field
        label="Invitér en quizmaster (e-mail)"
        name="email"
        type="email"
        autoComplete="off"
        required
      />
      <Button disabled={pending}>
        {pending ? "Sender..." : "Send invitation"}
      </Button>
    </form>
  );
}
