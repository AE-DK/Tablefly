"use client";

import Link from "next/link";
import { useActionState } from "react";
import { activate } from "../actions";

// Activation happens on a button click (POST) and not when the page opens,
// because mail programs sometimes open links automatically
export function ActivateForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(activate, undefined);

  if (state?.activated) {
    return (
      <p>
        Din konto er aktiveret.{" "}
        <Link href="/login" className="underline">
          Log ind
        </Link>
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      {state?.activated === false && (
        <p className="text-sm text-red-600">
          Linket er ugyldigt eller udløbet.{" "}
          <Link href="/resend" className="underline">
            Få et nyt link
          </Link>
        </p>
      )}
      <button
        disabled={pending}
        className="rounded bg-black p-2 text-white disabled:opacity-50"
      >
        Aktivér konto
      </button>
    </form>
  );
}
