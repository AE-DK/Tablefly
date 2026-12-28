import { LoggedOutOnly } from "../logged-out-only";
import { PageShell } from "@/components/page-shell";
import { TextLink } from "@/components/text-link";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <LoggedOutOnly>
      <PageShell title="Log ind">
        <LoginForm />
        <p className="mt-6 text-center text-sm text-muted">
          Har du ikke en konto? <TextLink href="/signup">Opret konto</TextLink>
        </p>
      </PageShell>
    </LoggedOutOnly>
  );
}
