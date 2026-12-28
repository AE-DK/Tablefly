import { Suspense } from "react";
import type { ReactNode } from "react";
import { redirectIfLoggedIn } from "@/lib/auth/session";

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function Check({ children }: { children: ReactNode }) {
  await redirectIfLoggedIn();
  return children;
}

// The page is only shown to someone who is not logged in. Nothing is shown while the
// check runs, so a logged-in user never sees the form flash by before being sent away.
export function LoggedOutOnly({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Check>{children}</Check>
    </Suspense>
  );
}
