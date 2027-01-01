import { cookies } from "next/headers";
import { Suspense } from "react";
import { DesignStyle } from "@/components/design-style";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { VenueHeader } from "@/components/venue-header";
import { findAnswer } from "@/lib/db/answers";
import {
  findActiveQuizNight,
  getQuizNightForTeams,
} from "@/lib/db/quiz-nights";
import { findTableByToken } from "@/lib/db/tables";
import { getStandings } from "@/lib/db/standings";
import { findTeamAtTable, findTeamByToken } from "@/lib/db/teams";
import { resolveDesign } from "@/lib/designs";
import { LiveRefresh } from "@/lib/realtime/live-refresh";
import { AnswerForm } from "./answer-form";
import { JoinForm, RejoinForm } from "./join-form";
import { Standing } from "./standing";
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
      <PageShell logoLink={false} title="Vi kan ikke finde bordet">
        <p className="text-muted">
          QR-koden virker ikke. Prøv at scanne den igen, eller spørg personalet.
        </p>
      </PageShell>
    );
  }

  const design = <DesignStyle design={resolveDesign(table.venueDesign)} />;
  const quizNight = await findActiveQuizNight(table.venueId);

  // The team is found from the cookie. It only counts if it belongs to this table, so
  // another table's cookie is ignored. The quiz night comes from the team, never from
  // the client.
  const teamToken = (await cookies()).get(TEAM_COOKIE)?.value;
  const foundTeam = teamToken ? await findTeamByToken(teamToken) : undefined;
  const team = foundTeam?.tableId === table.tableId ? foundTeam : undefined;

  if (!quizNight) {
    // The quiz is over: the team that played it still sees how it went. The quiz night
    // is no longer "active", so we ask for the team's own quiz night.
    const last = team
      ? await getQuizNightForTeams(team.quizNightId)
      : undefined;
    if (team && last?.status === "finished") {
      const standings = await getStandings(team.quizNightId);
      return (
        <>
          {design}
          <PageShell logoLink={false} title={team.name}>
            <div className="flex flex-col gap-4">
              <VenueHeader
                venueId={table.venueId}
                name={table.venueName}
                logoVersion={table.logoUpdatedAt?.getTime()}
              />
              <Notice tone="info">Tak for i aften!</Notice>
              <Standing rows={standings} teamId={team.id} final />
            </div>
          </PageShell>
        </>
      );
    }
    return (
      <>
        {design}
        <PageShell logoLink={false} title={table.tableName}>
          <div className="flex flex-col gap-2">
            <VenueHeader
                venueId={table.venueId}
                name={table.venueName}
                logoVersion={table.logoUpdatedAt?.getTime()}
              />
            <p className="text-muted">
              Der er ingen quiz i gang lige nu. Scan koden igen, når personalet
              siger, at quizzen er klar.
            </p>
          </div>
        </PageShell>
      </>
    );
  }

  if (team && team.quizNightId === quizNight.id) {
    // Without the correct answer: only the status, the question and its options
    const current = await getQuizNightForTeams(quizNight.id);
    const question = current?.currentQuestion;
    const chosenOptionId = question
      ? await findAnswer(team.id, question.id)
      : undefined;
    const chosenText = question?.options.find(
      (option) => option.id === chosenOptionId,
    )?.text;

    return (
      <>
        {design}
        <PageShell logoLink={false} title={team.name}>
          <div className="flex flex-col gap-4">
            <VenueHeader
                venueId={table.venueId}
                name={table.venueName}
                logoVersion={table.logoUpdatedAt?.getTime()}
              />
            {!question && (
              <>
                <Notice tone="info">I er med i quizzen.</Notice>
                <p className="text-muted">
                  Quizzen starter snart. Hold siden åben.
                </p>
              </>
            )}
            {question && (
              <>
                <p className="text-xl font-semibold">{question.text}</p>
                {chosenText !== undefined ? (
                  <>
                    <Notice tone="info">Jeres svar: {chosenText}</Notice>
                    <p className="text-muted">
                      {current?.status === "open"
                        ? "Svaret er afgivet. Vent på, at quizmasteren går videre."
                        : "Svarene er lukket. Vent på næste spørgsmål."}
                    </p>
                  </>
                ) : current?.status === "open" ? (
                  <AnswerForm
                    questionId={question.id}
                    options={question.options}
                  />
                ) : (
                  <p className="text-muted">
                    Svarene er lukket, og I nåede ikke at svare. Vent på næste
                    spørgsmål.
                  </p>
                )}
              </>
            )}
            {current?.status === "closed" && (
              <Standing
                rows={await getStandings(quizNight.id)}
                teamId={team.id}
              />
            )}
          </div>
          <LiveRefresh quizNightId={quizNight.id} />
        </PageShell>
      </>
    );
  }

  const teamAtTable = await findTeamAtTable(quizNight.id, table.tableId);
  // The phone has a team cookie, but the team is gone: the quizmaster removed it
  // (TAB-87) or deleted the quiz night in the lobby (TAB-89). The phone's session went
  // with the team, so findTeamByToken found nothing.
  const teamIsGone = teamToken !== undefined && foundTeam === undefined;
  return (
    <>
      {design}
      <PageShell logoLink={false} title={table.tableName}>
        <div className="flex flex-col gap-4">
          <VenueHeader
                venueId={table.venueId}
                name={table.venueName}
                logoVersion={table.logoUpdatedAt?.getTime()}
              />
          {teamAtTable ? (
            <>
              <p className="text-muted">
                Jeres bord er allerede med i quizzen som holdet{" "}
                <span className="font-semibold text-ink">
                  {teamAtTable.name}
                </span>
                . Er det jer, kan I komme ind igen her.
              </p>
              <RejoinForm token={token} />
            </>
          ) : (
            <>
              {teamIsGone && (
                <Notice tone="info">
                  Jeres hold er ikke længere med i quizaftenen. I kan deltage
                  igen med et nyt navn.
                </Notice>
              )}
              <p className="text-muted">
                Vælg et holdnavn og kom med. I skal ikke oprette en profil.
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
