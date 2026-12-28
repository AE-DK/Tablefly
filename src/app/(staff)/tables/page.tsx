import { Suspense } from "react";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon, PrinterIcon } from "@/components/icons";
import { requireStaffUser } from "@/lib/auth/session";
import { listTables } from "@/lib/db/tables";
import { TableForm } from "./table-form";
import { TableRow } from "./table-row";

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function TableList() {
  const user = await requireStaffUser();
  const tables = await listTables(user.venueId);

  return (
    <div className="flex flex-col gap-3">
      {tables.length === 0 ? (
        <p className="text-sm text-muted">
          Du har ikke oprettet nogen borde endnu.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-card-border rounded-control border border-card-border">
            {tables.map((t) => (
              // The key includes the name, so the row closes its edit field after a rename
              <TableRow key={`${t.id}-${t.name}`} id={t.id} name={t.name} />
            ))}
          </ul>
          <ButtonLink href="/tables/print" variant="primary">
            <PrinterIcon />
            Print QR-koder
          </ButtonLink>
        </>
      )}
    </div>
  );
}

export default function TablesPage() {
  return (
    <PageShell title="Borde">
      <div className="flex flex-col gap-6">
        {/* The side menu has this on a computer */}
        <div className="group-has-[[data-sidebar]]/app:lg:hidden">
          <ButtonLink href="/overview">
            <ArrowLeftIcon />
            Tilbage til oversigten
          </ButtonLink>
        </div>
        <TableForm />
        <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
          <TableList />
        </Suspense>
      </div>
    </PageShell>
  );
}
