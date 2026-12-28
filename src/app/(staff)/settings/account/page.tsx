import { requireStaffUser } from "@/lib/auth/session";
import { EmailForm } from "../email-form";
import { PasswordForm } from "../password-form";
import { SettingsSubpage } from "../subpage";

async function AccountContent() {
  const user = await requireStaffUser();
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">E-mail</h2>
        <EmailForm current={user.email} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Adgangskode</h2>
        <PasswordForm />
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <SettingsSubpage title="Min konto">
      <AccountContent />
    </SettingsSubpage>
  );
}
