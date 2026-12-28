import { Suspense } from "react";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { isChangeTokenValid } from "@/lib/auth/email-change";
import { ConfirmEmailForm } from "./confirm-email-form";

// searchParams is runtime data, so it must be read inside <Suspense>
async function ConfirmContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const newEmail =
    typeof token === "string" ? await isChangeTokenValid(token) : undefined;
  if (typeof token !== "string" || !newEmail) {
    return <Notice tone="error">Linket er ugyldigt eller udløbet.</Notice>;
  }
  return <ConfirmEmailForm token={token} newEmail={newEmail} />;
}

export default function ConfirmEmailPage(props: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <PageShell title="Bekræft ny e-mail">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <ConfirmContent searchParams={props.searchParams} />
      </Suspense>
    </PageShell>
  );
}
