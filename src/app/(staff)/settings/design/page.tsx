import { requireStaffUser } from "@/lib/auth/session";
import { resolveDesign } from "@/lib/designs";
import { DesignPicker } from "../design-picker";
import { SettingsSubpage } from "../subpage";

async function DesignContent() {
  const user = await requireStaffUser();
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Vælg det design, som holdenes skærme og jeres egne sider skal have.
      </p>
      <DesignPicker current={resolveDesign(user.venueDesign)} firstTime={false} />
    </div>
  );
}

export default function DesignPage() {
  return (
    <SettingsSubpage title="Design" wide>
      <DesignContent />
    </SettingsSubpage>
  );
}
