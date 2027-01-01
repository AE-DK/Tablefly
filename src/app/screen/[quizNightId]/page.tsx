import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { DesignStyle } from "@/components/design-style";
import { VenueHeader } from "@/components/venue-header";
import { requireStaffUser } from "@/lib/auth/session";
import { getQuizNightForScreen } from "@/lib/db/quiz-nights";
import {
  getAnswerStatus,
  getStandings,
  listTeams,
} from "@/lib/db/standings";
import { findLogoVersion } from "@/lib/db/venue";
import { resolveDesign } from "@/lib/designs";
import { isUuid } from "@/lib/quiz/is-uuid";
import { LiveRefresh } from "@/lib/realtime/live-refresh";

// The big screen in the venue (TAB-48). The quizmaster opens it on the venue's
// computer or TV, so it needs a staff login, and the quiz night must belong to the
// venue (N4, N5). It is read from across the room: full width and very large text.
//
// The views below read teams, answers and standings with the quiz night's id. That
// is only safe because getQuizNightForScreen has checked the venue first.

type Screen = NonNullable<Awaited<ReturnType<typeof getQuizNightForScreen>>>;
type ScreenQuestion = NonNullable<Screen["question"]>;
type Standing = Awaited<ReturnType<typeof getStandings>>[number];

type PageProps = { params: Promise<{ quizNightId: string }> };

const LETTERS = ["A", "B", "C", "D"];

// During the quiz the standings share the screen with the question, so only the top
// of them fits. By place and not by row, so teams with the same points are not cut.
const SHORT_STANDINGS_PLACES = 10;

// params and the session cookie are runtime data, so they must be read inside
// <Suspense>
async function BigScreen({ params }: PageProps) {
  const { quizNightId } = await params;
  const user = await requireStaffUser();
  const screen = isUuid(quizNightId)
    ? await getQuizNightForScreen(user.venueId, quizNightId)
    : undefined;
  if (!screen) notFound();
  const logoVersion = await findLogoVersion(screen.venue.id);

  return (
    <>
      {/* The screen is outside (staff), so it does not get the venue's design from
          that layout */}
      <DesignStyle design={resolveDesign(user.venueDesign)} />
      {screen.status !== "finished" && <LiveRefresh quizNightId={quizNightId} />}
      <main className="flex min-h-screen flex-col gap-10 p-8 lg:p-16">
        {/* Whose quiz it is (TAB-55). The venue comes from the quiz night, which
            getQuizNightForScreen has checked belongs to the user's venue */}
        <VenueHeader
          venueId={screen.venue.id}
          name={screen.venue.name}
          logoVersion={logoVersion}
          large
        />
        <ScreenContent quizNightId={quizNightId} screen={screen} />
      </main>
    </>
  );
}

function ScreenContent({
  quizNightId,
  screen,
}: {
  quizNightId: string;
  screen: Screen;
}) {
  if (screen.status === "finished") {
    return <FinishedView quizNightId={quizNightId} />;
  }
  if (screen.question === null) {
    return <LobbyView quizNightId={quizNightId} quizTitle={screen.quizTitle} />;
  }
  if (screen.status === "closed") {
    return <ClosedView quizNightId={quizNightId} question={screen.question} />;
  }
  return <OpenView quizNightId={quizNightId} question={screen.question} />;
}

async function LobbyView({
  quizNightId,
  quizTitle,
}: {
  quizNightId: string;
  quizTitle: string;
}) {
  const teams = await listTeams(quizNightId);
  return (
    <Centered>
      <h1 className="text-6xl font-bold wrap-anywhere lg:text-8xl">
        {quizTitle}
      </h1>
      <p className="text-3xl text-muted lg:text-5xl">
        Scan QR-koden på jeres bord for at være med
      </p>
      {teams.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-4">
          {teams.map((team) => (
            <li
              key={team.id}
              className="rounded-2xl border-4 border-card-border bg-card px-6 py-3 text-3xl font-semibold wrap-anywhere lg:text-5xl"
            >
              {team.name}
            </li>
          ))}
        </ul>
      )}
    </Centered>
  );
}

// Only how many have answered, never who: nobody is singled out in front of the room
async function OpenView({
  quizNightId,
  question,
}: {
  quizNightId: string;
  question: ScreenQuestion;
}) {
  const answerStatus = await getAnswerStatus(quizNightId);
  const counter = answerStatus
    ? `${answerStatus.answered} af ${answerStatus.total} hold har svaret`
    : null;
  return <QuestionView question={question} counter={counter} />;
}

async function ClosedView({
  quizNightId,
  question,
}: {
  quizNightId: string;
  question: ScreenQuestion;
}) {
  const answerStatus = await getAnswerStatus(quizNightId);
  const standings = await getStandings(quizNightId);
  const counter =
    answerStatus && answerStatus.correct !== null
      ? `${answerStatus.correct} af ${answerStatus.total} svarede rigtigt`
      : null;

  // Side by side on a TV, so the question, the answers and the standings fit
  // without scrolling
  return (
    <div className="grid flex-1 gap-10 lg:grid-cols-[2fr_1fr]">
      <QuestionView question={question} counter={counter} />
      <section className="flex flex-col gap-6">
        <h2 className="text-3xl font-bold lg:text-5xl">Stilling</h2>
        <StandingsList
          standings={standings.filter(
            (row) => row.rank <= SHORT_STANDINGS_PLACES,
          )}
        />
      </section>
    </div>
  );
}

async function FinishedView({ quizNightId }: { quizNightId: string }) {
  const standings = await getStandings(quizNightId);
  // rank and not the row, so teams sharing third place are all highlighted
  const podium = standings.filter((row) => row.rank <= 3);
  const rest = standings.filter((row) => row.rank > 3);

  return (
    <Centered>
      <h1 className="text-6xl font-bold lg:text-8xl">Tak for i aften!</h1>
      {podium.length > 0 && (
        <ol className="flex w-full max-w-5xl flex-col gap-4">
          {podium.map((row) => (
            <li
              key={row.id}
              className="flex items-baseline gap-6 rounded-2xl bg-accent px-8 py-5 text-left text-4xl font-bold text-on-accent lg:text-6xl"
            >
              <span className="shrink-0 tabular-nums">{row.rank}.</span>
              <span className="flex-1 wrap-anywhere">{row.name}</span>
              <span className="shrink-0 tabular-nums">{row.points} point</span>
            </li>
          ))}
        </ol>
      )}
      {rest.length > 0 && (
        <div className="w-full max-w-5xl">
          <StandingsList standings={rest} columns />
        </div>
      )}
    </Centered>
  );
}

function QuestionView({
  question,
  counter,
}: {
  question: ScreenQuestion;
  counter: string | null;
}) {
  // Only set when the answers are closed, see getQuizNightForScreen
  const { correctOptionId } = question;

  return (
    <div className="flex flex-1 flex-col gap-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4">
        <p className="text-2xl text-muted lg:text-4xl">
          Spørgsmål {question.number} af {question.total}
        </p>
        {counter && (
          <p className="text-3xl font-bold text-accent lg:text-5xl">
            {counter}
          </p>
        )}
      </div>
      <h1 className="text-5xl leading-tight font-bold wrap-anywhere lg:text-7xl">
        {question.text}
      </h1>
      <ul className="grid flex-1 grid-cols-2 gap-6">
        {question.options.map((option, index) => {
          const isCorrect = option.id === correctOptionId;
          const isWrong = correctOptionId !== null && !isCorrect;
          return (
            <li
              key={option.id}
              className={`flex items-center gap-6 rounded-2xl border-4 p-6 text-3xl wrap-anywhere lg:p-10 lg:text-5xl ${
                isCorrect
                  ? "border-accent bg-accent font-bold text-on-accent"
                  : "border-card-border bg-card"
              } ${isWrong ? "opacity-40" : ""}`}
            >
              <span
                className={`flex size-16 shrink-0 items-center justify-center rounded-full font-bold lg:size-24 ${
                  isCorrect ? "bg-card text-ink" : "bg-accent text-on-accent"
                }`}
              >
                {LETTERS[index]}
              </span>
              <span>
                {option.text}
                {isCorrect && " ✓"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StandingsList({
  standings,
  columns = false,
}: {
  standings: Standing[];
  // two columns on a wide screen, for a long list
  columns?: boolean;
}) {
  return (
    <ol
      className={`grid gap-x-12 gap-y-3 text-left text-2xl lg:text-4xl ${columns ? "lg:grid-cols-2" : ""}`}
    >
      {standings.map((row) => (
        <li key={row.id} className="flex items-baseline gap-4">
          <span className="w-14 shrink-0 text-muted tabular-nums">
            {row.rank}.
          </span>
          <span className="flex-1 wrap-anywhere">{row.name}</span>
          <span className="shrink-0 font-bold tabular-nums">{row.points}</span>
        </li>
      ))}
    </ol>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
      {children}
    </div>
  );
}

export default function ScreenPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center text-3xl text-muted">
          Henter...
        </main>
      }
    >
      <BigScreen {...props} />
    </Suspense>
  );
}
