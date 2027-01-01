import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { requireStaffUser } from "@/lib/auth/session";
import { listQuizNights } from "@/lib/db/quiz-nights";
import { getWinners } from "@/lib/db/standings";

type QuizNightRow = Awaited<ReturnType<typeof listQuizNights>>[number];
type Winner = Awaited<ReturnType<typeof getWinners>>[number];
type SearchParams = Promise<{ deleted?: string | string[] }>;

// open and closed are both "in progress" seen from the list
const STATUS_TEXT: Record<QuizNightRow["status"], string> = {
  lobby: "Venter på hold",
  open: "I gang",
  closed: "I gang",
  finished: "Afsluttet",
};

// The server can run in another time zone (UTC in Docker), so the time zone is fixed
const DATE = new Intl.DateTimeFormat("da-DK", {
  dateStyle: "medium",
  timeZone: "Europe/Copenhagen",
});
const TIME = new Intl.DateTimeFormat("da-DK", {
  timeStyle: "short",
  timeZone: "Europe/Copenhagen",
});
// "A, B og C"
const NAMES = new Intl.ListFormat("da", { type: "conjunction" });

function formatWhen(date: Date) {
  return `${DATE.format(date)} kl. ${TIME.format(date)}`;
}

// Only for finished quiz nights. Teams with the same points share first place, so a
// draw names all of them.
function winnerText(quizNight: QuizNightRow, winners: Winner[]) {
  if (quizNight.teamCount === 0) return "Ingen hold";
  if (winners.length === 0 || winners[0].points === 0) return "Ingen point";
  return `Vinder: ${NAMES.format(winners.map((w) => w.name))}`;
}

// Shown after a quiz night in the lobby has been deleted. Only the exact value, so no
// text from the address ends up on the page.
async function DeletedNotice({ searchParams }: { searchParams: SearchParams }) {
  const { deleted } = await searchParams;
  if (deleted !== "1") return null;
  return <Notice tone="info">Quizaftenen er slettet.</Notice>;
}

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function QuizNightList() {
  // The venue comes from the logged-in user, so a venue only sees its own (N4)
  const user = await requireStaffUser();
  const quizNights = await listQuizNights(user.venueId);

  if (quizNights.length === 0) {
    return (
      <p className="text-sm text-muted">
        Der har ikke været nogen quizaftener endnu. Start en fra en quiz.
      </p>
    );
  }

  const winners = await getWinners(
    quizNights.filter((q) => q.status === "finished").map((q) => q.id),
  );

  return (
    <ul className="divide-y divide-card-border rounded-control border border-card-border">
      {quizNights.map((quizNight) => (
        <li key={quizNight.id}>
          <Link
            href={`/quiz-nights/${quizNight.id}`}
            className="flex min-h-11 flex-col gap-1 px-3 py-2.5 hover:bg-field focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="min-w-0 font-medium wrap-anywhere">
                {quizNight.quizTitle}
              </span>
              <span
                className={`shrink-0 text-sm ${quizNight.status === "finished" ? "text-muted" : "font-semibold text-accent"}`}
              >
                {STATUS_TEXT[quizNight.status]}
              </span>
            </span>
            <span className="text-sm text-muted">
              {formatWhen(quizNight.createdAt)} · {quizNight.teamCount} hold
            </span>
            {quizNight.status === "finished" && (
              <span className="text-sm wrap-anywhere">
                {winnerText(
                  quizNight,
                  winners.filter((w) => w.quizNightId === quizNight.id),
                )}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function QuizNightsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <PageShell title="Quizaftener">
      <div className="flex flex-col gap-6">
        <div>
          <ButtonLink href="/quizzes">
            <ArrowLeftIcon />
            Tilbage til quizzer
          </ButtonLink>
        </div>
        <Suspense fallback={null}>
          <DeletedNotice searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
          <QuizNightList />
        </Suspense>
      </div>
    </PageShell>
  );
}
