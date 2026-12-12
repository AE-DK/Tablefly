import { useId } from "react";
import type { ComponentProps } from "react";

// A label, an input and an optional error message that belong together.
// text-base (16px) stops iPhones from zooming in when the field is tapped.
export function Field({
  label,
  error,
  ...props
}: ComponentProps<"input"> & { label: string; error?: string }) {
  const errorId = useId();

  return (
    <div>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {label}
        <input
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`min-h-11 rounded-control border bg-field px-3 text-base font-normal text-ink transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${error ? "border-danger" : "border-field-border"}`}
          {...props}
        />
      </label>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
