// The Tablefly Quiz logo: a question mark with wings ("fly"). It takes its colors from the
// design variables, so it follows the venue's design on the pages where one is set.
// src/app/icon.svg is the same mark with fixed colors, for the browser tab.
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 3.5 40 40"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <g fill="var(--color-accent)">
        <path d="M11 21C7 20.6 3.8 18 1.5 12.8 6.5 12.6 10.2 14.4 12.4 17.6Z" />
        <path d="M11.3 26.2C8.2 26.3 5.2 24.6 3 21.4 6.6 21 9.8 22 12 24Z" />
        <path d="M29 21C33 20.6 36.2 18 38.5 12.8 33.5 12.6 29.8 14.4 27.6 17.6Z" />
        <path d="M28.7 26.2C31.8 26.3 34.8 24.6 37 21.4 33.4 21 30.2 22 28 24Z" />
        <circle cx="20" cy="23" r="12" />
      </g>
      <path
        d="M16.4 19.8a3.7 3.7 0 1 1 5.3 3.3c-1.1.6-1.7 1.3-1.7 2.4"
        fill="none"
        stroke="var(--color-on-accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="30" r="1.5" fill="var(--color-on-accent)" />
    </svg>
  );
}

// Mark and name together
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-bold tracking-tight ${className}`}
    >
      <LogoMark />
      <span>
        Tablefly <span className="text-accent">Quiz</span>
      </span>
    </span>
  );
}
