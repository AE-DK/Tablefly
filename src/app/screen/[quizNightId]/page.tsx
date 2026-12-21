import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { DesignStyle } from "@/components/design-style";
import { requireStaffUser } from "@/lib/auth/session";
import { getQuizNightForScreen } from "@/lib/db/quiz-nights";
import { resolveDesign } from "@/lib/designs";
import { isUuid } from "@/lib/quiz/is-uuid";
import { LiveRefresh } from "@/lib/realtime/live-refresh";

// The big screen in the venue (TAB-48). The quizmaster opens it on the venue's
// computer or TV, so it needs a staff login, and the quiz night must belong to the
// venue (N4, N5). It is read from across the room: full width and very large text.

type Screen = NonNullable<Awaited<ReturnType<typeof getQuizNightForScreen>>>;
type ScreenQuestion = NonNullable<Screen["question"]>;

type PageProps = { params: Promise<{ quizNightId: string }> };

const LETTERS = ["A", "B", "C", "D"];

// params and the session cookie are runtime data, so they must be read inside
// <Suspense>
async function BigScreen({ params }: PageProps) {
  const { quizNightId } = await params;
  const user = await requireStaffUser();
  const screen = isUuid(quizNightId)
    ? await getQuizNightForScreen(user.venueId, quizNightId)
    : undefined;
  if (!screen) notFound();

  return (
    <>
      {/* The screen is outside (staff), so it does not get the venue's design from
          that layout */}
      <DesignStyle design={resolveDesign(user.venueDesign)} />
      {screen.status !== "finished" && <LiveRefresh quizNightId={quizNightId} />}
      <main className="flex min-h-screen flex-col gap-10 p-8 lg:p-16">
        {/* The venue's name and logo go here (TAB-55) */}
        <ScreenContent screen={screen} />
      </main>
    </>
  );
}

function ScreenContent({ screen }: { screen: Screen }) {
  if (screen.status === "finished") {
    return (
      <Centered>
        <h1 className="text-6xl font-bold lg:text-8xl">Tak for i aften!</h1>
      </Centered>
    );
  }

  if (screen.question === null) {
    return (
      <Centered>
        <h1 className="text-6xl font-bold wrap-anywhere lg:text-8xl">
          {screen.quizTitle}
        </h1>
        <p className="text-3xl text-muted lg:text-5xl">
          Scan QR-koden på jeres bord for at være med
        </p>
      </Centered>
    );
  }

  return <QuestionView question={screen.question} />;
}

function QuestionView({ question }: { question: ScreenQuestion }) {
  // Only set when the answers are closed, see getQuizNightForScreen
  const { correctOptionId } = question;

  return (
    <div className="flex flex-1 flex-col gap-10">
      <p className="text-2xl text-muted lg:text-4xl">
        Spørgsmål {question.number} af {question.total}
      </p>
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
