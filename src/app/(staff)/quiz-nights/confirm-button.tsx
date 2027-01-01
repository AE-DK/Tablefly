"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { SubmitButton } from "./submit-button";

// A button for something that cannot be undone, so it takes two clicks: the first one
// shows the warning, the second one sends the form. Used to delete a quiz (TAB-88) and
// a quiz night in the lobby (TAB-89).
export function ConfirmButton({
  action,
  label,
  warning,
  confirmLabel,
}: {
  action: () => Promise<void>;
  label: string;
  warning: string;
  confirmLabel: string;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="secondary"
        className="w-full text-danger"
        onClick={() => setConfirming(true)}
      >
        {label}
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <p role="status" className="text-center font-semibold">
        {warning}
      </p>
      <SubmitButton>{confirmLabel}</SubmitButton>
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={() => setConfirming(false)}
      >
        Nej, fortryd
      </Button>
    </form>
  );
}
