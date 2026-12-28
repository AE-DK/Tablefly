import { Suspense } from "react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";

// The frame around one topic under Indstillinger: a way back, and the content. Reading
// the session cookie is runtime data, so the content sits inside <Suspense>.
export function SettingsSubpage({
  title,
  wide = false,
  children,
}: {
  title: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <PageShell title={title} wide={wide}>
      <div className="flex flex-col gap-6">
        <div>
          <ButtonLink href="/settings">
            <ArrowLeftIcon />
            Tilbage til indstillinger
          </ButtonLink>
        </div>
        <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
          {children}
        </Suspense>
      </div>
    </PageShell>
  );
}
