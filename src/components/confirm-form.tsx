"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Button } from "./button";

// A button for something that cannot be undone: the first click asks "Er du sikker?" and
// only the second one sends the form. Hidden inputs go in as children.
export function ConfirmForm({
  action,
  label,
  confirmLabel,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  label: string;
  confirmLabel: string;
  children?: ReactNode;
}) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <Button type="button" variant="secondary" onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      {children}
      <span className="text-sm">Er du sikker?</span>
      <Button type="submit">{confirmLabel}</Button>
      <Button type="button" variant="secondary" onClick={() => setAsking(false)}>
        Annuller
      </Button>
    </form>
  );
}
