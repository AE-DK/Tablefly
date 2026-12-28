import { LoggedOutOnly } from "../logged-out-only";
import { PageShell } from "@/components/page-shell";
import { ResendForm } from "./resend-form";

export default function ResendPage() {
  return (
    <LoggedOutOnly>
      <PageShell title="Send aktiveringsmail igen">
        <ResendForm />
      </PageShell>
    </LoggedOutOnly>
  );
}
