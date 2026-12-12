import type { ReactNode } from "react";
import { Card } from "./card";

// The frame around every staff page: centered, narrow, and padded for phones
export function PageShell({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  // for pages with a grid, like the design picker
  wide?: boolean;
}) {
  return (
    <main
      className={`mx-auto flex w-full flex-1 flex-col justify-center gap-6 px-4 py-10 ${wide ? "max-w-5xl" : "max-w-md"}`}
    >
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
