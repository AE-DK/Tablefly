import { cookies } from "next/headers";
import { Suspense } from "react";
import { DesignStyle } from "@/components/design-style";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { findAnswer } from "@/lib/db/answers";
import {
  findActiveQuizNight,
  getQuizNightForTeams,
} from "@/lib/db/quiz-nights";
import { findTableByToken } from "@/lib/db/tables";
import { findTeamAtTable, findTeamByToken } from "@/lib/db/teams";
import { resolveDesign } from "@/lib/designs";
import { LiveRefresh } from "@/lib/realtime/live-refresh";
import { AnswerForm } from "./answer-form";
import { JoinForm, RejoinForm } from "./join-form";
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
        <PageShell title={team.name}>
          <div className="flex flex-col gap-4">
            <p className="text-lg font-semibold">{table.venueName}</p>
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
          </div>
          <LiveRefresh quizNightId={quizNight.id} />
        </PageShell>
      </>
    );
  }

  const teamAtTable = await findTeamAtTable(quizNight.id, table.tableId);
  return (
    <>
      {design}
      <PageShell title={table.tableName}>
        <div className="flex flex-col gap-4">
          <p className="text-lg font-semibold">{table.venueName}</p>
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
