"use client";

import { useActionState, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Button } from "@/components/button";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import {
  designVariables,
  designs,
  getDesign,
  type DesignId,
} from "@/lib/designs";
import { saveDesign, skipDesign } from "./actions";

function Check() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 10.5 3.5 3.5L15 7" />
    </svg>
  );
}

export function DesignPicker({
  current,
  firstTime,
}: {
  current: DesignId;
  // first visit after activation: the choice can be skipped, and there is no way back yet
  firstTime: boolean;
}) {
  // null = nothing tried on, so the saved design is shown. Keeping "no choice" apart
  // from a design means a newly saved design can never be overwritten by an old choice.
  const [tried, setTried] = useState<DesignId | null>(null);
  const [state, action, saving] = useActionState(saveDesign, undefined);
  const [skipState, skip, skipping] = useActionState(skipDesign, undefined);
  const pending = saving || skipping;

  const selected = tried ?? current;
  const changed = selected !== current;

  // Once saved, go to the overview. The page does it itself instead of the server action
  // redirecting, and it loads the page afresh (not through the router): after logging in,
  // the router still held an old answer for /overview ("choose a design first") and used
  // it, so the user stayed here. A fresh load also drops this page, so it is not kept
  // alive in the background with an old "saved" result.
  useEffect(() => {
    if ([state, skipState].some((result) => result && "saved" in result)) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a fresh load on purpose, see above
      window.location.href = "/overview";
    }
  }, [state, skipState]);

  // Try it on: the whole page gets the chosen design right away. Nothing is saved
  // until the venue confirms. The variables are set on <html> and removed again when
  // the choice is undone or this page is left, even if Next keeps the page alive in
  // the background (a <style> element would keep applying there).
  useEffect(() => {
    if (!changed) return;
    const root = document.documentElement;
    const variables = designVariables(selected);
    for (const [name, value] of Object.entries(variables)) {
      root.style.setProperty(name, value);
    }
    return () => {
      for (const name of Object.keys(variables))
        root.style.removeProperty(name);
    };
  }, [changed, selected]);

  // Next keeps a page alive in the background when you leave it. Without this, the
  // unconfirmed choice would still be there when you come back. Leaving discards it.
  useEffect(() => {
    return () => setTried(null);
  }, []);

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="design" value={selected} />

      {!firstTime && (
        <div>
          <ButtonLink href="/overview">
            <ArrowLeftIcon />
            Tilbage til oversigten
          </ButtonLink>
        </div>
      )}

      <div
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        role="radiogroup"
        aria-label="Design"
      >
        {designs.map((d) => {
          const isSelected = d.id === selected;
          return (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setTried(d.id)}
              className={`relative flex flex-col gap-3 rounded-card border-2 p-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${isSelected ? "border-accent bg-accent/10" : "border-card-border hover:border-field-border"}`}
            >
              {isSelected && (
                <span className="absolute right-5 top-5 z-10 grid size-7 place-items-center rounded-full bg-accent text-on-accent shadow-card">
                  <Check />
                </span>
              )}

              {/* An example screen. The design's variables are set on this element only. */}
              <span
                style={designVariables(d.id) as CSSProperties}
                className="block rounded-card bg-page p-3 text-ink"
              >
                <span className="mb-2 block text-center text-sm font-bold text-accent">
                  Tablefly Quiz
                </span>
                <span className="block rounded-card border border-card-border bg-card p-3 shadow-card">
                  <span className="mb-2 block text-sm font-bold">Bord 3</span>
                  <span className="mb-2 block rounded-control border border-field-border bg-field px-2 py-1.5 text-xs text-muted">
                    Holdnavn
                  </span>
                  <span className="block rounded-control bg-accent py-1.5 text-center text-xs font-semibold text-on-accent">
                    Send svar
                  </span>
                  <span className="mt-2 block text-xs text-muted">
                    Quizzen starter snart
                  </span>
                </span>
              </span>

              <span>
                <span className="block text-sm font-semibold">{d.name}</span>
                <span className="block text-xs text-muted">
                  {d.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {state && "error" in state && <Notice tone="error">{state.error}</Notice>}

      {/* Stays at the bottom of the screen, so the choice can be confirmed from anywhere */}
      <div className="sticky bottom-3 flex flex-col gap-3 rounded-card border border-card-border bg-card p-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <p className="px-1 text-sm text-muted">
          {changed
            ? `Du prøver "${getDesign(selected).name}". Bekræft for at bruge det på hele stedet.`
            : `Nuværende design: "${getDesign(current).name}".`}
        </p>
        <div className="flex flex-wrap gap-2">
          {changed && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTried(null)}
            >
              Fortryd
            </Button>
          )}
          {firstTime && (
            <Button variant="secondary" formAction={skip} formNoValidate>
              Spring over
            </Button>
          )}
          <Button disabled={pending || (!changed && !firstTime)}>
            {pending
              ? "Gemmer..."
              : changed
                ? "Bekræft for hele stedet"
                : "Brug dette design"}
          </Button>
        </div>
      </div>
    </form>
  );
}
