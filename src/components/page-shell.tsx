import type { ReactNode } from "react";
import { Card } from "./card";

// The frame around every staff page: centered, narrow, and padded for phones
export function PageShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-10">
      <p className="text-center text-lg font-bold tracking-tight text-accent">
        Tablefly Quiz
      </p>
      <Card>
        <h1 className="mb-6 text-2xl font-bold tracking-tight">{title}</h1>
        {children}
      </Card>
    </main>
  );
}
