import { PageShell } from "@/components/page-shell";
import { ResendForm } from "./resend-form";

export default function ResendPage() {
  return (
    <PageShell title="Send aktiveringsmail igen">
      <ResendForm />
    </PageShell>
  );
}
