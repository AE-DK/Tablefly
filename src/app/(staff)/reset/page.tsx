import { Suspense } from "react";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { TextLink } from "@/components/text-link";
import { isResetTokenValid } from "@/lib/auth/password-reset";
import { ResetForm } from "./reset-form";

// searchParams is runtime data, so it must be read inside <Suspense>
async function ResetContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !(await isResetTokenValid(token))) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="error">Linket er ugyldigt eller udløbet.</Notice>
        <p className="text-sm">
          <TextLink href="/forgot">Få et nyt link</TextLink>
        </p>
      </div>
    );
  }
  return <ResetForm token={token} />;
}

export default function ResetPage(props: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <PageShell title="Vælg ny adgangskode">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <ResetContent searchParams={props.searchParams} />
      </Suspense>
    </PageShell>
  );
}
