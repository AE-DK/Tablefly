import { Suspense } from "react";
import { PageShell } from "@/components/page-shell";
import { Notice } from "@/components/notice";
import { ActivateForm } from "./activate-form";

// searchParams is runtime data, so it must be read inside <Suspense>
async function ActivateContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  if (typeof token !== "string") {
    return <Notice tone="error">Linket er ugyldigt.</Notice>;
  }
  return <ActivateForm token={token} />;
}

export default function ActivatePage(props: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <PageShell title="Aktivér din konto">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <ActivateContent searchParams={props.searchParams} />
      </Suspense>
    </PageShell>
  );
}
