import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "secondary";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:brightness-110 active:brightness-95",
  secondary:
    "border border-field-border bg-card text-ink hover:bg-field active:brightness-95",
};

// min-h-11 is 44px, the smallest comfortable touch target on a phone.
// Shared with ButtonLink, so a link that looks like a button is identical.
export function buttonClass(variant: ButtonVariant = "primary") {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-base font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]}`;
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button className={`${buttonClass(variant)} ${className}`} {...props} />
  );
}
