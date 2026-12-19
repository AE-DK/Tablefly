"use client";

import { useRouter } from "next/navigation";
import { Fragment, type ReactNode } from "react";

// Next keeps a page alive in the background when you leave it, so a form would
// still show old values and messages the next time it is opened. bfcacheId is new
// for every visit, and a new key makes React start the form over.
export function ResetOnVisit({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
