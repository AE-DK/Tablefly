import type { ReactNode } from "react";

// Small outline icons, drawn here so we need no icon package.
// They take their color from the text around them.
function Icon({ size, children }: { size: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={`${size} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function ArrowLeftIcon() {
  return (
    <Icon size="size-4">
      <path d="M12 4 6 10l6 6" />
    </Icon>
  );
}

export function PrinterIcon() {
  return (
    <Icon size="size-5">
      <path d="M6 7V3h8v4M6 14H4V8h12v6h-2M6 12h8v5H6z" />
    </Icon>
  );
}
