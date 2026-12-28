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

export function HomeIcon() {
  return (
    <Icon size="size-5">
      <path d="M3 9.5 10 3l7 6.5V17H12v-5H8v5H3z" />
    </Icon>
  );
}

export function QrIcon() {
  return (
    <Icon size="size-5">
      <rect x="3" y="3" width="5.5" height="5.5" rx="1" />
      <rect x="11.5" y="3" width="5.5" height="5.5" rx="1" />
      <rect x="3" y="11.5" width="5.5" height="5.5" rx="1" />
      <path d="M11.5 11.5h2v2h-2zM15 15h2v2h-2zM15 11.5h2M11.5 15h1" />
    </Icon>
  );
}

export function SettingsIcon() {
  return (
    <Icon size="size-5">
      <path d="M3 6h9M16 6h1M3 14h1M8 14h9" />
      <circle cx="14" cy="6" r="2" />
      <circle cx="6" cy="14" r="2" />
    </Icon>
  );
}

export function LogoutIcon() {
  return (
    <Icon size="size-5">
      <path d="M8 4H4v12h4M12 6l4 4-4 4M16 10H8" />
    </Icon>
  );
}
