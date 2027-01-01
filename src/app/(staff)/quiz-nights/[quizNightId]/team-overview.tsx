import {
  getAnswerStatus,
  getStandings,
  listTeams,
} from "@/lib/db/standings";
import { TeamAdminList } from "./team-admin";

type Status = "lobby" | "open" | "closed" | "finished";

// The teams on the quizmaster's page: who has joined (lobby), who has answered (open,
// TAB-46), and the standings (closed and finished, TAB-50). Until the quiz night is
// finished the quizmaster can also rename or remove a team (TAB-87).
// quizNightId must come from requireQuizNight, which has checked the venue (N4).
export async function TeamOverview({
  quizNightId,
  status,
}: {
  quizNightId: string;
  status: Status;
}) {
  if (status === "lobby") return <JoinedTeams quizNightId={quizNightId} />;
  if (status === "open") {
    return (
      <>
        <AnswerStatus quizNightId={quizNightId} />
        <ManageTeams quizNightId={quizNightId} />
      </>
    );
  }
  if (status === "closed") {
    return (
      <>
        <Standings quizNightId={quizNightId} />
        <ManageTeams quizNightId={quizNightId} />
      </>
    );
  }
  return <Standings quizNightId={quizNightId} />;
}

async function JoinedTeams({ quizNightId }: { quizNightId: string }) {
  const teams = await listTeams(quizNightId);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">Hold, der er med ({teams.length})</h2>
      {teams.length === 0 ? (
        <p className="text-sm text-muted">Ingen hold endnu.</p>
      ) : (
        <TeamAdminList quizNightId={quizNightId} teams={teams} />
      )}
    </section>
  );
}

// During the quiz the list of teams is the answer status or the standings, where the
// buttons do not fit on a phone. So they are folded away below.
async function ManageTeams({ quizNightId }: { quizNightId: string }) {
  const teams = await listTeams(quizNightId);
  if (teams.length === 0) return null;
  return (
    <details className="rounded-control border border-card-border">
      <summary className="flex min-h-11 cursor-pointer items-center px-3 font-semibold hover:bg-field">
        Ret eller fjern et hold
      </summary>
      <div className="border-t border-card-border p-3">
        <TeamAdminList quizNightId={quizNightId} teams={teams} />
      </div>
    </details>
  );
}

async function AnswerStatus({ quizNightId }: { quizNightId: string }) {
  const answerStatus = await getAnswerStatus(quizNightId);
  if (!answerStatus) return null;
  const { answered, total, teams } = answerStatus;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">
        {answered} af {total} hold har svaret
      </h2>
      <ul className="flex flex-col gap-1 text-sm">
        {teams.map((team) => (
          <li key={team.id} className="flex justify-between gap-4">
            <span className="wrap-anywhere">{team.name}</span>
            {team.hasAnswered ? (
              <span className="shrink-0 font-semibold text-accent">
                ✓ Har svaret
              </span>
            ) : (
              <span className="shrink-0 text-muted">venter</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Standings({ quizNightId }: { quizNightId: string }) {
  const standings = await getStandings(quizNightId);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">Stilling</h2>
      {standings.length === 0 ? (
        <p className="text-sm text-muted">Ingen hold var med.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-muted">
            <tr>
              <th className="w-10 pb-1 font-normal">Nr.</th>
              <th className="pb-1 font-normal">Hold</th>
              <th className="pb-1 text-right font-normal">Point</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((row) => (
              <tr key={row.id} className="border-t border-card-border">
                <td className="py-1 tabular-nums">{row.rank}.</td>
                <td className="py-1 wrap-anywhere">{row.name}</td>
                <td className="py-1 text-right font-semibold tabular-nums">
                  {row.points}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
