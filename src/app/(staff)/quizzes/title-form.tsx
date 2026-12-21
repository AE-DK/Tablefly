"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import type { TitleState } from "./actions";

// Used both to create a quiz and to change the title of one
export function TitleForm({
  action,
  label,
  buttonText,
  title = "",
}: {
  action: (prev: TitleState, formData: FormData) => Promise<TitleState>;
  label: string;
  buttonText: string;
  title?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {/* React resets the form after each save, so the typed title must come back
          from the server to stay in the field */}
      <Field
        label={label}
        name="title"
        placeholder="Fredagsquiz"
        maxLength={80}
        required
        defaultValue={state?.title ?? title}
      />
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.saved && <Notice tone="info">Titlen er gemt.</Notice>}
      <Button disabled={pending}>{pending ? "Gemmer..." : buttonText}</Button>
    </form>
  );
}
