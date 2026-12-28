import { requireStaffUser } from "@/lib/auth/session";
import { findLogoVersion } from "@/lib/db/venue";
import { LogoForm } from "../logo-form";
import { SettingsSubpage } from "../subpage";
import { VenueNameForm } from "../venue-name-form";

async function VenueContent() {
  const user = await requireStaffUser();
  const logoVersion = await findLogoVersion(user.venueId);
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Stedets navn</h2>
        <VenueNameForm name={user.venueName} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Logo</h2>
        <LogoForm
          venueId={user.venueId}
          venueName={user.venueName}
          logoVersion={logoVersion}
        />
      </section>
    </div>
  );
}

export default function VenuePage() {
  return (
    <SettingsSubpage title="Sted">
      <VenueContent />
    </SettingsSubpage>
  );
}
