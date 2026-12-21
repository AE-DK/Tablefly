import { cookies } from "next/headers";
import { Suspense } from "react";
import { DesignStyle } from "@/components/design-style";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { findActiveQuizNight } from "@/lib/db/quiz-nights";
import { findTableByToken } from "@/lib/db/tables";
import { findTeamByToken, tableHasTeam } from "@/lib/db/teams";
import { resolveDesign } from "@/lib/designs";
import { LiveRefresh } from "@/lib/realtime/live-refresh";
import { JoinForm } from "./join-form";
import { TEAM_COOKIE, TOKEN_FORMAT } from "./team-cookie";

// params and cookies are runtime data, so they are read inside <Suspense>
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

  const design = <DesignStyle design={resolveDesign(table.venueDesign)} />;
  const quizNight = await findActiveQuizNight(table.venueId);

  if (!quizNight) {
    return (
      <>
        {design}
        <PageShell title={table.tableName}>
          <div className="flex flex-col gap-2">
            <p className="text-lg font-semibold">{table.venueName}</p>
            <p className="text-muted">
              Der er ingen quiz i gang lige nu. Scan koden igen, når personalet
              siger, at quizzen er klar.
            </p>
          </div>
        </PageShell>
      </>
    );
  }

  // The team is found from the cookie. It only counts if it belongs to this table in
  // the quiz night that is going on now, so an old cookie or another table's cookie
  // is ignored.
  const teamToken = (await cookies()).get(TEAM_COOKIE)?.value;
  const team = teamToken ? await findTeamByToken(teamToken) : undefined;
  const isOurTeam =
    team?.quizNightId === quizNight.id && team.tableId === table.tableId;

  if (isOurTeam) {
    return (
      <>
        {design}
        <PageShell title={team.name}>
          <div className="flex flex-col gap-2">
            <p className="text-lg font-semibold">{table.venueName}</p>
            <Notice tone="info">I er med i quizzen.</Notice>
            <p className="text-muted">
              {quizNight.status === "lobby"
                ? "Quizzen starter snart. Hold siden åben."
                : "Quizzen er i gang. Hold siden åben."}
            </p>
          </div>
          <LiveRefresh quizNightId={quizNight.id} />
        </PageShell>
      </>
    );
  }

  const alreadyJoined = await tableHasTeam(quizNight.id, table.tableId);
  return (
    <>
      {design}
      <PageShell title={table.tableName}>
        <div className="flex flex-col gap-4">
          <p className="text-lg font-semibold">{table.venueName}</p>
          {alreadyJoined ? (
            <p className="text-muted">
              Jeres bord er allerede med i quizzen fra en anden telefon.
            </p>
          ) : (
            <>
              <p className="text-muted">
                Tryk på knappen for at deltage som hold. I skal hverken oprette
                en profil eller skrive navne.
              </p>
              <JoinForm token={token} />
            </>
          )}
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
