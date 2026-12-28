import { requireStaffUser } from "@/lib/auth/session";
import { DeleteVenueForm } from "../delete-venue-form";
import { SettingsSubpage } from "../subpage";

async function DeleteContent() {
  const user = await requireStaffUser();
  return <DeleteVenueForm venueName={user.venueName} />;
}

export default function DeletePage() {
  return (
    <SettingsSubpage title="Slet stedet">
      <DeleteContent />
    </SettingsSubpage>
  );
}
