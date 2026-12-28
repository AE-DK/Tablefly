import { Suspense } from "react";
import type { ReactNode } from "react";
import { DesignStyle } from "@/components/design-style";
import { getCurrentStaffUser } from "@/lib/auth/session";
import { resolveDesign } from "@/lib/designs";
import { Sidebar } from "./sidebar";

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
      {/* The side menu sits inside this div, so pages can react to it with group-has. It
          makes room for itself on a computer when logged in, and not when printing. */}
      <div className="group/app flex flex-1 flex-col lg:has-[[data-sidebar]]:pl-64 print:!pl-0">
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>
        {children}
      </div>
    </>
  );
}
