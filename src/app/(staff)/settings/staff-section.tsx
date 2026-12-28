import { requireStaffUser } from "@/lib/auth/session";
import { listPendingInvitations, listStaffUsers } from "@/lib/db/staff";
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
      <ul className="flex flex-col gap-1 text-sm">
        {members.map((member) => (
          <li key={member.id}>
            {member.email}
            {member.id === user.id && " (dig)"}
          </li>
        ))}
        {pending.map((invitation) => (
          <li key={invitation.id} className="text-muted">
            {invitation.email} (inviteret, har ikke svaret endnu)
          </li>
        ))}
      </ul>
      <InviteForm />
    </div>
  );
}
