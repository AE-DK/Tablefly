"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonVariant } from "@/components/button";

const DOUBLE_CLICK_MS = 500;

// The button of a form that moves the quiz night on. It is turned off in two cases:
// - while we wait for the server
// - the first half second it is shown. After a click the next button appears at the same
//   place, for example "Næste spørgsmål" after "Vis svar". On a double click the
//   second click would hit it, and the server cannot see that it was a mistake.
export function SubmitButton({
  children,
  variant,
  className = "w-full",
}: {
  children: ReactNode;
  variant?: ButtonVariant;
  className?: string;
}) {
  const { pending } = useFormStatus();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), DOUBLE_CLICK_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Button disabled={pending || !ready} variant={variant} className={className}>
      {children}
    </Button>
  );
}
