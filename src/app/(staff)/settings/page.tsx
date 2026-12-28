import { Suspense } from "react";
import { PageShell } from "@/components/page-shell";
import { requireStaffUser } from "@/lib/auth/session";
import { findLogoVersion } from "@/lib/db/venue";
import { resolveDesign } from "@/lib/designs";
import { DesignPicker } from "./design-picker";
import { DeleteVenueForm } from "./delete-venue-form";
import { EmailForm } from "./email-form";
import { LogoForm } from "./logo-form";
import { PasswordForm } from "./password-form";
import { StaffSection } from "./staff-section";
import { VenueNameForm } from "./venue-name-form";

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function DesignSettings() {
  const user = await requireStaffUser();
  // null means the venue has not chosen yet: this is the first visit
  const firstTime = user.venueDesign === null;
  const logoVersion = await findLogoVersion(user.venueId);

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
      {/* On the first visit the venue only chooses a design, so the page stays short */}
      {!firstTime && (
        <>
          <h2 className="mt-4 text-lg font-bold">Stedets navn</h2>
          <VenueNameForm name={user.venueName} />
          <h2 className="mt-4 text-lg font-bold">Logo</h2>
          <LogoForm
            venueId={user.venueId}
            venueName={user.venueName}
            logoVersion={logoVersion}
          />
          <h2 className="mt-4 text-lg font-bold">Quizmastere</h2>
          <StaffSection />
          <h2 className="mt-4 text-lg font-bold">E-mail</h2>
          <EmailForm current={user.email} />
          <h2 className="mt-4 text-lg font-bold">Adgangskode</h2>
          <PasswordForm />
          <h2 className="mt-4 text-lg font-bold text-danger">Slet stedet</h2>
          <DeleteVenueForm venueName={user.venueName} />
        </>
      )}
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
