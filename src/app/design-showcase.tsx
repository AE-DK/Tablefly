"use client";

import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { designVariables, getDesign, type DesignId } from "@/lib/designs";

// Four designs that look very different from each other
const shown: DesignId[] = ["clean", "pub", "arcade", "nordic"];

const answers = ["Mount Everest", "K2", "Kilimanjaro", "Mont Blanc"];

// A team's phone in one design. The design's variables are set on this element only.
function PhoneExample({ design }: { design: DesignId }) {
  return (
    <div className="mx-auto w-64 rounded-[2.25rem] border border-card-border bg-card p-2 shadow-xl">
      <div
        style={designVariables(design) as CSSProperties}
        className="flex min-h-[27rem] flex-col gap-4 rounded-[1.75rem] bg-page p-4 text-ink transition-colors duration-300"
      >
        <p className="pt-2 text-center text-sm font-bold text-accent">
          Dit sted
        </p>
        <div className="flex flex-col gap-3 rounded-card border border-card-border bg-card p-4 shadow-card">
          <p className="text-xs text-muted">Spørgsmål 3 af 10</p>
          <p className="text-base font-bold leading-snug">
            Hvad hedder verdens højeste bjerg?
          </p>
          <div className="flex flex-col gap-2">
            {answers.map((answer, index) => (
              <span
                key={answer}
                className={`rounded-control border px-3 py-2 text-sm ${index === 0 ? "border-accent bg-accent font-semibold text-on-accent" : "border-field-border bg-field"}`}
              >
                {answer}
              </span>
            ))}
          </div>
        </div>
        <span className="mt-auto rounded-control bg-accent py-2.5 text-center text-sm font-semibold text-on-accent">
          Send svar
        </span>
      </div>
    </div>
  );
}

// "intro" is the heading and text above the buttons, so the left column reads as one block
export function DesignShowcase({ intro }: { intro: ReactNode }) {
  const [selected, setSelected] = useState<DesignId>("clean");
  const design = getDesign(selected);

  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <div className="flex flex-col gap-8">
        {intro}
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Vælg et design"
        >
          {shown.map((id) => {
            const active = id === selected;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(id)}
                className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${active ? "border-accent bg-accent text-on-accent" : "border-field-border bg-card text-ink hover:bg-field"}`}
              >
                {getDesign(id).name}
              </button>
            );
          })}
        </div>
        <div aria-live="polite">
          <p className="text-lg font-semibold">{design.name}</p>
          <p className="text-muted">{design.description}</p>
        </div>
      </div>
      <PhoneExample design={selected} />
    </div>
  );
}
