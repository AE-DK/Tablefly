"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
// Only names and a number: this file must never import generateQuiz or anything that
// reads the API keys (N2). The AI is called by the server action.
import { MAX_WISH, type FollowUpMode } from "@/lib/ai/follow-up-request";
import type { AiFollowUpState } from "../../../actions";

const BUTTONS: Record<FollowUpMode, string> = {
  harder: "Gør sværere",
  replace: "Erstat spørgsmålet",
};

// TAB-19. One form with two buttons: the pressed button's name and value ("mode")
// are sent with the form.
export function AiFollowUpForm({
  action,
}: {
  action: (prev: AiFollowUpState, formData: FormData) => Promise<AiFollowUpState>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  // Only to show "AI skriver …" on the button that was pressed
  const [pressed, setPressed] = useState<FollowUpMode>("harder");

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">Få hjælp fra AI</h2>
        <p className="text-sm text-muted">
          Resultatet bliver et udkast, som skal godkendes.
        </p>
      </div>
      <form action={formAction} className="flex flex-col gap-4">
        {/* After an error the wish comes back from the server, so it is not lost */}
        <Field
          label="Dit ønske til AI (valgfrit)"
          name="wish"
          placeholder="fx om dansk fodbold i stedet"
          maxLength={MAX_WISH}
          defaultValue={state?.wish}
          error={state?.wishError}
        />
        {state?.error && <Notice tone="error">{state.error}</Notice>}
        {/* Both are turned off while the AI works, so one press is one request */}
        <div className="flex flex-col gap-2 sm:flex-row">
          {(Object.keys(BUTTONS) as FollowUpMode[]).map((mode) => (
            <Button
              key={mode}
              name="mode"
              value={mode}
              variant="secondary"
              disabled={pending}
              onClick={() => setPressed(mode)}
              className="sm:flex-1"
            >
              {pending && pressed === mode ? "AI skriver …" : BUTTONS[mode]}
            </Button>
          ))}
        </div>
        {pending && (
          <p className="text-sm text-muted" role="status">
            Det kan tage op til et minut.
          </p>
        )}
      </form>
    </section>
  );
}
