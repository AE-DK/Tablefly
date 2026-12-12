import { Suspense } from "react";
import type { ReactNode } from "react";
import { DesignStyle } from "@/components/design-style";
import { getCurrentStaffUser } from "@/lib/auth/session";
import { resolveDesign } from "@/lib/designs";

// Reading the session cookie is runtime data, so it must sit inside <Suspense>.
// Pages that are not logged in (login, signup) simply get the default design.
async function VenueDesign() {
  const user = await getCurrentStaffUser();
  if (!user) return null;
  return <DesignStyle design={resolveDesign(user.venueDesign)} />;
}

export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <VenueDesign />
      </Suspense>
      {children}
    </>
  );
}
