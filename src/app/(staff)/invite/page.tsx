import { Suspense } from "react";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { findInvitation } from "@/lib/auth/invitation";
import { InviteForm } from "./invite-form";

// searchParams is runtime data, so it must be read inside <Suspense>
async function InviteContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const invitation =
    typeof token === "string" ? await findInvitation(token) : undefined;
  if (typeof token !== "string" || !invitation) {
    return (
      <Notice tone="error">
        Linket er ugyldigt eller udløbet. Bed stedet om en ny invitation.
      </Notice>
    );
  }
  return (
    <InviteForm
      token={token}
      email={invitation.email}
      venueName={invitation.venueName}
    />
  );
}

export default function InvitePage(props: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <PageShell title="Du er inviteret">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <InviteContent searchParams={props.searchParams} />
      </Suspense>
    </PageShell>
  );
}
