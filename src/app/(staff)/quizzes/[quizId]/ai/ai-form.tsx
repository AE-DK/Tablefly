"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
// Only the labels: this file must never import generateQuiz or anything that reads
// the API keys (N2). The AI is called by the server action.
import { DIFFICULTIES } from "@/lib/ai/quiz-request";
import type { AiRequestState } from "../../actions";

export function AiForm({
  action,
}: {
  action: (prev: AiRequestState, formData: FormData) => Promise<AiRequestState>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  // React resets the form after each try. After an error the typed values come back
  // from the server, so the quizmaster can just press again.
  const values = state?.values;
  const difficulty = values?.difficulty || "mixed";

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <Field
        label="Emne"
        name="topic"
        placeholder="Danmarks historie"
        minLength={2}
        maxLength={100}
        required
        defaultValue={values?.topic}
        error={state?.errors?.topic}
      />
      <Field
        label="Antal spørgsmål"
        name="count"
        type="number"
        inputMode="numeric"
        min={1}
        max={20}
        required
        defaultValue={values?.count ?? "10"}
        error={state?.errors?.count}
      />

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Sværhedsgrad</legend>
        {Object.entries(DIFFICULTIES).map(([value, label]) => (
          <label
            key={value}
            className="flex min-h-11 items-center gap-2 text-base capitalize"
          >
            <input
              type="radio"
              name="difficulty"
              value={value}
              required
              defaultChecked={difficulty === value}
              className="size-5 accent-accent"
            />
            {label}
          </label>
        ))}
        {state?.errors?.difficulty && (
          <p className="mt-1.5 text-sm text-danger">
            {state.errors.difficulty}
          </p>
        )}
      </fieldset>

      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {/* Turned off while the AI works, so one press is one request */}
      <Button disabled={pending}>
        {pending ? "AI skriver spørgsmål …" : "Få spørgsmål"}
      </Button>
      {pending && (
        <p className="text-sm text-muted" role="status">
          Det kan tage op til et minut.
        </p>
      )}
    </form>
  );
}
