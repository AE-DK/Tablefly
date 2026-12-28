import type { Metadata } from "next";
import { ButtonLink } from "@/components/button-link";
import { Logo } from "@/components/logo";
import { TextLink } from "@/components/text-link";
import { designs } from "@/lib/designs";
import { DesignShowcase } from "./design-showcase";

export const metadata: Metadata = {
  title: "Tablefly Quiz – pubquiz til caféer og barer",
  description:
    "Hvert bord scanner en QR-kode og er med som ét hold. Ingen app og ingen login. Du laver quizzen, og storskærmen viser spørgsmål og stilling.",
};

const steps = [
  {
    title: "Bordet scanner en QR-kode",
    text: "Gæsterne åbner kameraet, scanner koden på bordet og vælger et holdnavn. Ingen app og ingen login.",
  },
  {
    title: "Quizmasteren styrer",
    text: "Lav din egen quiz, eller få et udkast fra AI, som du læser igennem og godkender. Start den, og gå videre spørgsmål for spørgsmål.",
  },
  {
    title: "Storskærmen viser det hele",
    text: "Spørgsmål og stilling vises på storskærmen og opdateres, mens holdene svarer.",
  },
];

const points = [
  "Ét hold pr. bord, så ingen svarer dobbelt",
  "Gæster opgiver kun et holdnavn, ingen personlige oplysninger",
  "Flere quizmastere på samme konto",
  "Jeres navn og logo på holdenes skærme",
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Logo className="text-lg" />
        <nav className="flex items-center gap-4" aria-label="Log ind og opret">
          <TextLink href="/login">
            Log ind
          </TextLink>
          <ButtonLink href="/signup" variant="primary" className="min-h-10 text-sm">
            Opret konto
          </ButtonLink>
        </nav>
      </header>

      <main className="flex flex-1 flex-col">
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 -z-10 h-[32rem] bg-gradient-to-b from-accent/10 to-transparent"
          />
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 pb-20 pt-16 text-center sm:pt-24">
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
              Pubquiz til dit sted.
              <span className="block text-accent">Uden app.</span>
            </h1>
            <p className="max-w-xl text-lg text-muted">
              Hvert bord scanner en QR-kode og er med som ét hold. Du laver
              quizzen, og storskærmen viser spørgsmål og stilling.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/signup" variant="primary" className="px-6">
                Opret konto
              </ButtonLink>
              <ButtonLink href="/login" className="px-6">
                Log ind
              </ButtonLink>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-16">
          <h2 className="mb-10 text-center text-3xl font-bold tracking-tight">
            Sådan virker det
          </h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="flex flex-col gap-3 rounded-card border border-card-border bg-card p-6 shadow-card"
              >
                <span className="grid size-9 place-items-center rounded-full bg-accent/10 text-sm font-bold text-accent">
                  {index + 1}
                </span>
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y border-card-border bg-card">
          <div className="mx-auto w-full max-w-6xl px-5 py-20">
            <DesignShowcase
              intro={
                <div className="flex max-w-xl flex-col gap-3">
                  <h2 className="text-3xl font-bold tracking-tight">
                    Dit sted, dit udtryk
                  </h2>
                  <p className="text-lg text-muted">
                    Vælg mellem {designs.length} designs, og tilføj jeres navn
                    og logo. Her er fire af dem, som holdene ser dem på
                    telefonen.
                  </p>
                </div>
              }
            />
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-16">
          <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent text-on-accent"
                >
                  <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 10.5 3.5 3.5L15 7" />
                  </svg>
                </span>
                <span className="text-lg">{point}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-20">
          <div className="flex flex-col items-center gap-5 rounded-card bg-accent px-6 py-14 text-center text-on-accent">
            <h2 className="text-3xl font-bold tracking-tight">
              Klar til jeres første quizaften?
            </h2>
            <p className="max-w-lg opacity-90">
              Opret en konto, lav borde og QR-koder, og vælg et design.
            </p>
            <ButtonLink href="/signup" className="px-6">
              Opret konto
            </ButtonLink>
          </div>
        </section>
      </main>

      <footer className="border-t border-card-border">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 text-sm text-muted">
          <Logo className="text-sm text-ink" />
          <TextLink href="/login">Log ind</TextLink>
        </div>
      </footer>
    </div>
  );
}
