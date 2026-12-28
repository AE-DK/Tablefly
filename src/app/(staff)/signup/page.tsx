import { LoggedOutOnly } from "../logged-out-only";
import { PageShell } from "@/components/page-shell";
import { TextLink } from "@/components/text-link";
import { SignupForm } from "./signup-form";

export default function SignupPage() {
  return (
    <LoggedOutOnly>
      <PageShell title="Opret konto til dit sted">
        <SignupForm />
        <p className="mt-6 text-center text-sm text-muted">
          Har du allerede en konto? <TextLink href="/login">Log ind</TextLink>
        </p>
      </PageShell>
    </LoggedOutOnly>
  );
}
