"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { designVariables, getDesign, type DesignId } from "@/lib/designs";

// Four designs that look very different from each other
const shown: DesignId[] = ["playful", "pub", "arcade", "clean"];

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

// Where the visitor is in the section, from 0 (just arriving) to 1 (leaving).
// On a computer the content stays in place while the section scrolls past, so progress
// is measured over the extra height. On a phone, the section scrolls by as normal and
// progress is measured over the whole time it is on screen.
function scrollProgress(section: HTMLElement) {
  const rect = section.getBoundingClientRect();
  const viewport = window.innerHeight;
  const pinned = window.matchMedia("(min-width: 1024px)").matches;
  const raw = pinned
    ? -rect.top / (rect.height - viewport)
    : (viewport - rect.top) / (viewport + rect.height);
  return Math.min(1, Math.max(0, raw));
}

// "intro" is the heading and text above the buttons, so the left column reads as one block.
// The design changes by itself while the visitor scrolls, so the first thing they see is
// that the look can change. The buttons still work and win until the next change by scroll.
export function DesignShowcase({ intro }: { intro: ReactNode }) {
  const [selected, setSelected] = useState<DesignId>(shown[0]);
  const section = useRef<HTMLElement>(null);
  const design = getDesign(selected);

  useEffect(() => {
    // People who have asked for less motion get the buttons only
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lastIndex = -1;
    let waiting = false;

    function update() {
      waiting = false;
      if (!section.current || reduced.matches) return;
      const index = Math.min(
        shown.length - 1,
        Math.floor(scrollProgress(section.current) * shown.length),
      );
      // Only when the scroll moves on to another design, so a click is not undone at once
      if (index !== lastIndex) {
        lastIndex = index;
        setSelected(shown[index]);
      }
    }

    function onScroll() {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    // On a computer the section is tall and the content sticks to the screen meanwhile
    <section
      ref={section}
      className="border-y border-card-border bg-card lg:h-[320vh]"
    >
      <div className="lg:sticky lg:top-0 lg:flex lg:h-screen lg:items-center">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-20 lg:grid-cols-2">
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
      </div>
    </section>
  );
}
