import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { requireStaffUser } from "@/lib/auth/session";
import { resolveDesign } from "@/lib/designs";
import { DesignPicker } from "./design-picker";

const topics = [
  {
    href: "/settings/design",
    title: "Design",
    text: "Hvordan holdenes skærme og jeres sider ser ud.",
  },
  {
    href: "/settings/venue",
    title: "Sted",
    text: "Stedets navn og logo.",
  },
  {
    href: "/settings/team",
    title: "Quizmastere",
    text: "Hvem der har adgang, og invitationer.",
  },
  {
    href: "/settings/account",
    title: "Min konto",
    text: "Din e-mail og din adgangskode.",
  },
];

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function SettingsContent() {
  const user = await requireStaffUser();

  // null means the venue has not chosen a design yet: the first visit after activation.
  // Then the design is the only thing to do here, and it can be skipped.
  if (user.venueDesign === null) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">
          Vælg et design til jeres skærme. Du kan altid ændre det senere under
          Indstillinger.
        </p>
        <DesignPicker current={resolveDesign(null)} firstTime />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <ButtonLink href="/overview">
          <ArrowLeftIcon />
          Tilbage til oversigten
        </ButtonLink>
      </div>
      <nav aria-label="Indstillinger" className="flex flex-col gap-3">
        {topics.map((topic) => (
          <TopicLink key={topic.href} {...topic} />
        ))}
        <TopicLink
          href="/settings/delete"
          title="Slet stedet"
          text="Slet stedet og alt, der hører til."
          danger
        />
      </nav>
    </div>
  );
}

function TopicLink({
  href,
  title,
  text,
  danger = false,
}: {
  href: string;
  title: string;
  text: string;
  danger?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-0.5 rounded-control border border-card-border bg-card px-4 py-3 transition hover:bg-field focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className={`text-base font-semibold ${danger ? "text-danger" : ""}`}>
        {title}
      </span>
      <span className="text-sm text-muted">{text}</span>
    </Link>
  );
}

export default function SettingsPage() {
  return (
    // The design choices are shown side by side, so the first visit needs the wide frame
    <PageShell title="Indstillinger" wide>
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <SettingsContent />
      </Suspense>
    </PageShell>
  );
}
