"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import type { QuestionInput } from "@/lib/quiz/validate-question";
import type { QuestionState } from "./actions";

const OPTION_INDEXES = [0, 1, 2, 3];

// Used both to write a new question and to change one
export function QuestionForm({
  action,
  question,
}: {
  action: (prev: QuestionState, formData: FormData) => Promise<QuestionState>;
  question?: QuestionInput;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  // React resets the form after each save. After an error the typed values come
  // back from the server, so the quizmaster does not have to write them again.
  const values = state?.question ?? question;

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <Field
        label="Spørgsmål"
        name="text"
        maxLength={200}
        required
        defaultValue={values?.text}
      />

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-sm text-muted">
          Skriv fire svarmuligheder, og vælg det rigtige svar.
        </legend>
        {OPTION_INDEXES.map((index) => (
          <div key={index}>
            <Field
              label={`Svar ${index + 1}`}
              name="option"
              maxLength={100}
              required
              defaultValue={values?.options[index]?.text}
            />
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="radio"
                name="correct"
                value={index}
                required
                defaultChecked={values?.options[index]?.isCorrect}
                aria-label={`Rigtigt svar: svar ${index + 1}`}
                className="size-5 accent-accent"
              />
              Rigtigt svar
            </label>
          </div>
        ))}
      </fieldset>

      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Button disabled={pending}>
        {pending ? "Gemmer..." : "Gem spørgsmål"}
      </Button>
    </form>
  );
}
