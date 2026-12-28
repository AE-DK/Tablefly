import { Button } from "@/components/button";
import { ConfirmForm } from "@/components/confirm-form";
import { requireStaffUser } from "@/lib/auth/session";
import { listPendingInvitations, listStaffUsers } from "@/lib/db/staff";
import { cancelInvitation, removeQuizmaster, resendInvitation } from "./actions";
import { InviteForm } from "./invite-form";

// The venue's quizmasters: who has access, who has been invited, and a form to invite more
export async function StaffSection() {
  const user = await requireStaffUser();
  const [members, invitations] = await Promise.all([
    listStaffUsers(user.venueId),
    listPendingInvitations(user.venueId),
  ]);
  // An address that already has access here is no longer "invited"
  const pending = invitations.filter(
    (invitation) => !members.some((member) => member.email === invitation.email),
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Alle med adgang kan oprette og styre stedets quizzer, borde og
        indstillinger.
      </p>
      <ul className="flex flex-col gap-3 text-sm">
        {members.map((member) => (
          <li key={member.id} className="flex flex-wrap items-center gap-2">
            <span>
              {member.email}
              {member.id === user.id && " (dig)"}
            </span>
            {/* Not yourself: that also means the last quizmaster is never removed */}
            {member.id !== user.id && (
              <ConfirmForm
                action={removeQuizmaster}
                label="Fjern"
                confirmLabel="Ja, fjern"
              >
                <input type="hidden" name="id" value={member.id} />
              </ConfirmForm>
            )}
          </li>
        ))}
        {pending.map((invitation) => (
          <li key={invitation.id} className="flex flex-wrap items-center gap-2">
            <span className="text-muted">
              {invitation.email} (inviteret, har ikke svaret endnu)
            </span>
            <form action={resendInvitation}>
              <input type="hidden" name="id" value={invitation.id} />
              <Button type="submit" variant="secondary">
                Send igen
              </Button>
            </form>
            <form action={cancelInvitation}>
              <input type="hidden" name="id" value={invitation.id} />
              <Button type="submit" variant="secondary">
                Træk tilbage
              </Button>
            </form>
          </li>
        ))}
      </ul>
      <InviteForm />
    </div>
  );
}
