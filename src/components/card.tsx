import type { ReactNode } from "react";

// motion-safe: people who have turned off animations in their system do not get it
export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-card border border-card-border bg-card p-6 shadow-card motion-safe:animate-rise sm:p-8">
      {children}
    </div>
  );
}
