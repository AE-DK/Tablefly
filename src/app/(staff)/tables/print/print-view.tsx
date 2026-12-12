"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon, PrinterIcon } from "@/components/icons";

type Sheet = { id: string; name: string; svg: string };

// large: one A4 page per table, to lay in the middle of the table
// small: many cut-out cards per page, to put in a small table stand
const formats = {
  large: "Stor (én pr. side)",
  small: "Lille (til bordholder)",
};

export function PrintView({ sheets }: { sheets: Sheet[] }) {
  const [format, setFormat] = useState<keyof typeof formats>("large");
  const large = format === "large";

  return (
    <>
      <div className="flex flex-col gap-3 print:hidden">
        <div>
          <ButtonLink href="/tables">
            <ArrowLeftIcon />
            Tilbage til borde
          </ButtonLink>
        </div>
        <div className="flex gap-2" role="group" aria-label="Størrelse">
          {(Object.keys(formats) as (keyof typeof formats)[]).map((key) => (
            <Button
              key={key}
              type="button"
              variant={key === format ? "primary" : "secondary"}
              aria-pressed={key === format}
              onClick={() => setFormat(key)}
            >
              {formats[key]}
            </Button>
          ))}
        </div>
        <Button onClick={() => window.print()}>
          <PrinterIcon />
          Print QR-koder
        </Button>
      </div>

      <div
        className={
          large
            ? "grid gap-6 sm:grid-cols-2 print:block"
            : "grid grid-cols-2 gap-3 sm:grid-cols-3 print:gap-2"
        }
      >
        {sheets.map((t) => (
          <section
            key={t.id}
            className={
              large
                ? "flex flex-col items-center gap-3 rounded-card border border-card-border bg-card p-6 print:break-after-page print:border-0 print:p-0"
                : // dashed border = cutting line, break-inside-avoid keeps a card on one page
                  "flex flex-col items-center gap-1 border border-dashed border-field-border bg-card p-2 print:break-inside-avoid"
            }
          >
            <h2 className={large ? "text-3xl font-bold" : "text-sm font-bold"}>
              {t.name}
            </h2>
            <div
              className={large ? "w-full max-w-72 print:max-w-md" : "w-full"}
              dangerouslySetInnerHTML={{ __html: t.svg }}
            />
            <p
              className={
                large ? "text-center text-base" : "text-center text-xs"
              }
            >
              Scan og deltag i quizzen
            </p>
          </section>
        ))}
      </div>
    </>
  );
}
