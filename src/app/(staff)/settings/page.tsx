import { Suspense } from "react";
import { PageShell } from "@/components/page-shell";
import { requireStaffUser } from "@/lib/auth/session";
import { resolveDesign } from "@/lib/designs";
import { DesignPicker } from "./design-picker";

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function DesignSettings() {
  const user = await requireStaffUser();
  // null means the venue has not chosen yet: this is the first visit
  const firstTime = user.venueDesign === null;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {firstTime
          ? "Vælg et design til jeres skærme. Du kan altid ændre det senere under Indstillinger."
          : "Vælg det design, som holdenes skærme og jeres egne sider skal have."}
      </p>
      <DesignPicker
        current={resolveDesign(user.venueDesign)}
        firstTime={firstTime}
      />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <PageShell title="Indstillinger" wide>
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <DesignSettings />
      </Suspense>
    </PageShell>
  );
}
