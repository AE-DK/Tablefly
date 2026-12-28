import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/button";
import { ButtonLink } from "@/components/button-link";
import { QrIcon, SettingsIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { requireStaffUser } from "@/lib/auth/session";
import { logout } from "../actions";
import { QuizIcon } from "../quizzes/quiz-icon";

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

      <nav
        className="flex flex-col gap-3 lg:grid lg:grid-cols-3"
        aria-label="Hovedmenu"
      >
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

      {/* On a computer, "Log ud" is in the side menu */}
      <form action={logout} className="lg:hidden">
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
