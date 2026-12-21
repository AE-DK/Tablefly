"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { TEAM_NAME_MAX } from "@/lib/team-name";
import { joinQuiz } from "./actions";

export function JoinForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(joinQuiz, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      <Field
        label="Holdnavn"
        name="name"
        required
        maxLength={TEAM_NAME_MAX}
        autoComplete="off"
        // The form is reset after each submit, so the typed name is put back
        defaultValue={state?.name}
        error={state?.error}
      />
      <p className="text-sm text-muted">
        Find på et navn til holdet. Skriv ikke jeres rigtige navne.
      </p>
      <Button disabled={pending} className="w-full">
        {pending ? "Kommer med..." : "Kom med i quizzen"}
      </Button>
    </form>
  );
}
