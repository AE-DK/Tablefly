import { Suspense } from "react";
import { ActivateForm } from "./activate-form";

// searchParams is runtime data, so it must be read inside <Suspense>
async function ActivateContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  if (typeof token !== "string") return <p>Linket er ugyldigt.</p>;
  return <ActivateForm token={token} />;
}

export default function ActivatePage(props: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <main className="mx-auto w-full max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Aktivér din konto</h1>
      <Suspense fallback={<p>Henter...</p>}>
        <ActivateContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
