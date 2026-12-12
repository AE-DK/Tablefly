import { Suspense } from "react";
import { requireStaffUser } from "@/lib/auth/session";
import { listTables } from "@/lib/db/tables";
import { tableQrSvg } from "@/lib/qr";
import { PrintView } from "./print-view";

async function QrSheets() {
  const user = await requireStaffUser();
  const tables = await listTables(user.venueId);

  if (tables.length === 0) {
    return <p className="text-muted">Opret først nogle borde.</p>;
  }

  const sheets = await Promise.all(
    tables.map(async (t) => ({ ...t, svg: await tableQrSvg(t.qrToken) })),
  );

  return <PrintView sheets={sheets} />;
}

export default function PrintPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 print:p-0">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <QrSheets />
      </Suspense>
    </main>
  );
}
