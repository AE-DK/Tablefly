"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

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

      <label className="flex flex-col gap-1">
        Adgangskode
        <input
          name="password"
          type="password"
          required
          className="rounded border p-2"
        />
      </label>

      {state?.message && <p className="text-sm text-red-600">{state.message}</p>}
      {state?.needsActivation && (
        <Link href="/resend" className="text-sm underline">
          Send aktiveringsmailen igen
        </Link>
      )}

      <button
        disabled={pending}
        className="rounded bg-black p-2 text-white disabled:opacity-50"
      >
        Log ind
      </button>
    </form>
  );
}
