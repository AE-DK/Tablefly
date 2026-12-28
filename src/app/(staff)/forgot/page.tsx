import { LoggedOutOnly } from "../logged-out-only";
import { PageShell } from "@/components/page-shell";
import { TextLink } from "@/components/text-link";
import { ForgotForm } from "./forgot-form";

export default function ForgotPage() {
  return (
    <LoggedOutOnly>
      <PageShell title="Glemt adgangskode">
        <ForgotForm />
        <p className="mt-6 text-center text-sm text-muted">
          <TextLink href="/login">Tilbage til log ind</TextLink>
        </p>
      </PageShell>
    </LoggedOutOnly>
  );
}
