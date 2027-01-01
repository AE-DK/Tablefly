import Link from "next/link";
import { Button } from "@/components/button";
import { HomeIcon, LogoutIcon, QrIcon, SettingsIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { VenueHeader } from "@/components/venue-header";
import { getCurrentStaffUser } from "@/lib/auth/session";
import { findLogoVersion } from "@/lib/db/venue";
import { logout } from "./actions";
import { QuizNightIcon } from "./quiz-nights/quiz-night-icon";
import { QuizIcon } from "./quizzes/quiz-icon";
import { SidebarLink } from "./sidebar-links";

// The side menu on a computer. It only exists for a logged-in venue that has chosen a
// design: before that the venue is on its way through the first-time choice. The layout
// finds it with data-sidebar and moves the pages to make room (phones never see it).
export async function Sidebar() {
  const user = await getCurrentStaffUser();
  if (!user || user.venueDesign === null) return null;
  const logoVersion = await findLogoVersion(user.venueId);

  return (
    <aside
      data-sidebar
      className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col gap-6 border-r border-card-border bg-card p-4 lg:flex print:hidden"
    >
      <Link href="/overview" aria-label="Tablefly Quiz, oversigten" className="px-3 pt-2 text-sm">
        <Logo />
      </Link>
      <VenueHeader
        venueId={user.venueId}
        name={user.venueName}
        logoVersion={logoVersion}
      />
      <nav aria-label="Hovedmenu" className="flex flex-col gap-1">
        <SidebarLink href="/overview">
          <HomeIcon />
          Oversigt
        </SidebarLink>
        <SidebarLink href="/tables">
          <QrIcon />
          Borde og QR-koder
        </SidebarLink>
        <SidebarLink href="/quizzes">
          <QuizIcon />
          Quizzer
        </SidebarLink>
        <SidebarLink href="/quiz-nights">
          <QuizNightIcon />
          Quizaftener
        </SidebarLink>
        <SidebarLink href="/settings">
          <SettingsIcon />
          Indstillinger
        </SidebarLink>
      </nav>
      <div className="mt-auto flex flex-col gap-3">
        <p className="truncate px-3 text-xs text-muted">{user.email}</p>
        <form action={logout}>
          <Button variant="secondary" className="w-full">
            <LogoutIcon />
            Log ud
          </Button>
        </form>
      </div>
    </aside>
  );
}
