"use client";

import { useActionState } from "react";
import { resendActivation } from "../actions";

export function ResendForm() {
  const [state, action, pending] = useActionState(resendActivation, undefined);

  if (state?.sent) {
    return (
      <p>
        Hvis e-mailen har en konto, har vi sendt en mail til den. Tjek også
        spam.
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        E-mail
        <input
          name="email"
          type="email"
          required
          className="rounded border p-2"
        />
      </label>
      <button
        disabled={pending}
        className="rounded bg-black p-2 text-white disabled:opacity-50"
      >
        Send mail
      </button>
    </form>
  );
}
