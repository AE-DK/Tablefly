import { Suspense } from "react";
import { DesignStyle } from "@/components/design-style";
import { PageShell } from "@/components/page-shell";
import { findTableByToken } from "@/lib/db/tables";
import { resolveDesign } from "@/lib/designs";

// Matches what generateToken().slice(0, 32) produces. Anything else cannot be a
// real token, so we do not even ask the database.
const TOKEN_FORMAT = /^[0-9a-f]{32}$/;

// params is runtime data, so it must be read inside <Suspense>
async function TableWelcome({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const table = TOKEN_FORMAT.test(token)
    ? await findTableByToken(token)
    : undefined;

  if (!table) {
    return (
      <PageShell title="Vi kan ikke finde bordet">
        <p className="text-muted">
          QR-koden virker ikke. Prøv at scanne den igen, eller spørg personalet.
        </p>
      </PageShell>
    );
  }

  return (
    <>
      <DesignStyle design={resolveDesign(table.venueDesign)} />
      <PageShell title={table.tableName}>
        <div className="flex flex-col gap-2">
          <p className="text-lg font-semibold">{table.venueName}</p>
          <p className="text-muted">
            Quizzen er ikke startet endnu. Hold siden åben, så kommer I med, når
            den starter.
          </p>
        </div>
      </PageShell>
    </>
  );
}

export default function PlayPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={<p className="p-6 text-center text-sm text-muted">Henter...</p>}
    >
      <TableWelcome params={params} />
    </Suspense>
  );
}
