import { Suspense } from "react";
import { Button } from "@/components/button";
import { PageShell } from "@/components/page-shell";
import { TextLink } from "@/components/text-link";
import { requireStaffUser } from "@/lib/auth/session";
import { logout } from "../actions";

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function VenueInfo() {
  const user = await requireStaffUser();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-lg font-semibold">{user.venueName}</p>
        <p className="text-sm text-muted">Logget ind som {user.email}</p>
      </div>
      <TextLink href="/tables">Borde og QR-koder</TextLink>
      <form action={logout}>
        <Button variant="secondary">Log ud</Button>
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
