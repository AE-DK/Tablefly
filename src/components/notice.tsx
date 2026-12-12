import type { ReactNode } from "react";

const tones = {
  error: "bg-danger/10 text-danger",
  info: "bg-accent/10 text-ink",
};

export function Notice({
  tone,
  children,
}: {
  tone: keyof typeof tones;
  children: ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-control px-3 py-2.5 text-sm ${tones[tone]}`}
    >
      {children}
    </p>
  );
}
