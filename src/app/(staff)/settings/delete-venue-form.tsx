"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { deleteVenueAccount } from "./actions";

export function DeleteVenueForm({ venueName }: { venueName: string }) {
  const [state, action, pending] = useActionState(deleteVenueAccount, undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        Sletter {venueName} og alt, der hører til: quizzer, spørgsmål,
        quizaftener, hold, svar, borde, logo og alle quizmastere. Det kan ikke
        fortrydes, og alle bordenes QR-koder holder op med at virke.
      </p>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        label="Din adgangskode"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="confirm" value="yes" required className="mt-1" />
        Jeg ved, at det ikke kan fortrydes.
      </label>
      <Button disabled={pending}>{pending ? "Sletter..." : "Slet stedet"}</Button>
    </form>
  );
}
