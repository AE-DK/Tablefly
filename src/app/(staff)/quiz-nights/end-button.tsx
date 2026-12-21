"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { SubmitButton } from "./submit-button";

// Ending the quiz night cannot be undone, so it takes two clicks
export function EndButton({ action }: { action: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={() => setConfirming(true)}
      >
        Afslut quizaftenen nu
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <p role="status" className="text-center font-semibold">
        Er du sikker?
      </p>
      <SubmitButton>Ja, afslut</SubmitButton>
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={() => setConfirming(false)}
      >
        Nej, fortsæt
      </Button>
    </form>
  );
}
