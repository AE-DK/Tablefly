"use client";

import { useActionState } from "react";
import { signup } from "../actions";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        Stedets navn
        <input name="venueName" required className="rounded border p-2" />
      </label>
      {state?.errors.venueName && (
        <p className="text-sm text-red-600">{state.errors.venueName}</p>
      )}

      <label className="flex flex-col gap-1">
        E-mail
        <input
          name="email"
          type="email"
          required
          className="rounded border p-2"
        />
      </label>
      {state?.errors.email && (
        <p className="text-sm text-red-600">{state.errors.email}</p>
      )}

      <label className="flex flex-col gap-1">
        Adgangskode
        <input
          name="password"
          type="password"
          required
          className="rounded border p-2"
        />
      </label>
      {state?.errors.password && (
        <p className="text-sm text-red-600">{state.errors.password}</p>
      )}

      <button
        disabled={pending}
        className="rounded bg-black p-2 text-white disabled:opacity-50"
      >
        Opret konto
      </button>
    </form>
  );
}
