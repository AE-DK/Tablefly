import { Suspense } from "react";
import { requireStaffUser } from "@/lib/auth/session";
import { logout } from "../actions";

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function VenueInfo() {
  const user = await requireStaffUser();

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">{user.venueName}</h1>
      <p className="mb-4 text-sm">Logget ind som {user.email}</p>
      <form action={logout}>
        <button className="rounded border p-2">Log ud</button>
      </form>
    </>
  );
}

export default function OverviewPage() {
  return (
    <main className="mx-auto w-full max-w-sm p-6">
      <Suspense fallback={<p>Henter...</p>}>
        <VenueInfo />
      </Suspense>
    </main>
  );
}
