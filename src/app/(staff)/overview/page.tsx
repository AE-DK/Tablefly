import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/button";
import { ButtonLink } from "@/components/button-link";
import { PageShell } from "@/components/page-shell";
import { requireStaffUser } from "@/lib/auth/session";
import { logout } from "../actions";
import { QuizIcon } from "../quizzes/quiz-icon";

// Small outline icons, drawn here so we need no icon package
function QrIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="5.5" height="5.5" rx="1" />
      <rect x="11.5" y="3" width="5.5" height="5.5" rx="1" />
      <rect x="3" y="11.5" width="5.5" height="5.5" rx="1" />
      <path d="M11.5 11.5h2v2h-2zM15 15h2v2h-2zM15 11.5h2M11.5 15h1" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3 6h9M16 6h1M3 14h1M8 14h9" />
      <circle cx="14" cy="6" r="2" />
      <circle cx="6" cy="14" r="2" />
    </svg>
  );
}

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function VenueInfo() {
  const user = await requireStaffUser();
  // First time after activation: offer the choice of design (can be skipped)
  if (user.venueDesign === null) redirect("/settings");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-lg font-semibold">{user.venueName}</p>
        <p className="text-sm text-muted">Logget ind som {user.email}</p>
      </div>

      <nav className="flex flex-col gap-3" aria-label="Hovedmenu">
        <ButtonLink href="/tables" className="w-full justify-start">
          <QrIcon />
          Borde og QR-koder
        </ButtonLink>
        <ButtonLink href="/quizzes" className="w-full justify-start">
          <QuizIcon />
          Quizzer
        </ButtonLink>
        <ButtonLink href="/settings" className="w-full justify-start">
          <SettingsIcon />
          Indstillinger
        </ButtonLink>
      </nav>

      <form action={logout}>
        <Button variant="secondary" className="w-full">
          Log ud
        </Button>
      </form>
    </div>
  );
}

export default function OverviewPage() {
  return (
    <PageShell title="Oversigt">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <VenueInfo />
      </Suspense>
    </PageShell>
  );
}
