import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { LiveRefresh } from "@/lib/realtime/live-refresh";
import { OptionList } from "../../quizzes/option-list";
import { ResetOnVisit } from "../../quizzes/reset-on-visit";
import {
  closeAnswersAction,
  deleteQuizNightAction,
  endQuizNightAction,
  nextQuestionAction,
  startQuizAction,
} from "../actions";
import { ConfirmButton } from "../confirm-button";
import { EndButton } from "../end-button";
import { requireQuizNight } from "../require-quiz-night";
import { SubmitButton } from "../submit-button";
import { TeamAnswers } from "./team-answers";
import { TeamOverview } from "./team-overview";

type QuizNight = Awaited<ReturnType<typeof requireQuizNight>>;

type PageProps = {
  params: Promise<{ quizNightId: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
};

const STATUS_TEXT: Record<QuizNight["status"], string> = {
  lobby: "Venter på hold",
  open: "Spørgsmål åbent",
  closed: "Svaret vises",
  finished: "Afsluttet",
};

// params, searchParams and the session cookie are runtime data, so they must be read
// inside <Suspense>
async function QuizNightControl({ params, searchParams }: PageProps) {
  const { quizNightId } = await params;
  const { notice } = await searchParams;
  const quizNight = await requireQuizNight(quizNightId);

  return (
    <PageShell title={quizNight.quiz.title}>
      <div className="flex flex-col gap-6">
        {/* Another device of the quizmaster can change the quiz night, so the page
            follows it in realtime until it is finished */}
        {quizNight.status !== "finished" && (
          <LiveRefresh quizNightId={quizNight.id} />
        )}
        <div className="flex flex-wrap gap-3">
          {/* A finished quiz night is usually opened from the list (TAB-89) */}
          {quizNight.status === "finished" ? (
            <ButtonLink href="/quiz-nights">
              <ArrowLeftIcon />
              Tilbage til quizaftener
            </ButtonLink>
          ) : (
            <ButtonLink href="/quizzes">
              <ArrowLeftIcon />
              Tilbage til quizzer
            </ButtonLink>
          )}
          {/* A new tab, so the quizmaster can drag it to the TV and keep this page */}
          <ButtonLink
            href={`/screen/${quizNight.id}`}
            target="_blank"
            rel="noopener"
          >
            Åbn storskærm
          </ButtonLink>
        </div>
        <p className="font-semibold text-accent">
          {STATUS_TEXT[quizNight.status]}
        </p>
        {notice === "moved" && (
          <Notice tone="info">
            Quizaftenen er allerede gået videre. Her er den aktuelle tilstand.
          </Notice>
        )}
        {/* A new key for every state makes React start the buttons over, so a click
            belongs to the state it was made in */}
        <ResetOnVisit>
          <div
            key={`${quizNight.status}-${quizNight.currentQuestionId}`}
            className="flex flex-col gap-6"
          >
            <CurrentState quizNight={quizNight} />
            <TeamOverview
              quizNightId={quizNight.id}
              status={quizNight.status}
            />
            {quizNight.status === "finished" && (
              <TeamAnswers
                quizNightId={quizNight.id}
                questions={quizNight.quiz.questions}
              />
            )}
            {quizNight.status !== "finished" && (
              <div className="flex flex-col gap-3 border-t border-card-border pt-6">
                <EndButton action={endQuizNightAction.bind(null, quizNight.id)} />
                {/* Only before the start: then no team has answered, and a quiz
                    night opened by mistake can go without a trace (TAB-89) */}
                {quizNight.status === "lobby" && (
                  <ConfirmButton
                    action={deleteQuizNightAction.bind(null, quizNight.id)}
                    label="Slet quizaftenen"
                    warning="Quizaftenen og de hold, der er med, slettes. Det kan ikke fortrydes."
                    confirmLabel="Ja, slet quizaftenen"
                  />
                )}
              </div>
            )}
          </div>
        </ResetOnVisit>
      </div>
    </PageShell>
  );
}

function CurrentState({ quizNight }: { quizNight: QuizNight }) {
  if (quizNight.status === "finished") {
    return <p>Quizaftenen er slut.</p>;
  }

  const { questions } = quizNight.quiz;
  const index = questions.findIndex(
    (q) => q.id === quizNight.currentQuestionId,
  );

  // No current question: the quiz night is in the lobby
  if (index === -1) {
    return (
      <>
        <p>
          Holdene kan nu scanne QR-koden på deres bord. Start quizzen, når alle
          er klar.
        </p>
        <form action={startQuizAction.bind(null, quizNight.id)}>
          <SubmitButton>Start quizzen</SubmitButton>
        </form>
      </>
    );
  }

  const question = questions[index];
  const isOpen = quizNight.status === "open";
  const isLast = index === questions.length - 1;
  const action = isOpen ? closeAnswersAction : nextQuestionAction;

  return (
    <>
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted">
          Spørgsmål {index + 1} af {questions.length}
        </p>
        <h2 className="text-lg font-semibold wrap-anywhere">{question.text}</h2>
        <OptionList options={question.options} />
      </div>
      {/* The id of the question goes with the click, so an old tab cannot close or skip
          a question that the quizmaster is not looking at */}
      <form
        action={action.bind(null, quizNight.id, question.id)}
        className="flex flex-col gap-2"
      >
        {/* "Vis svar" closes the answers (closeAnswers). It is named after what the
            room sees, because closing and showing the answer happen in one click */}
        <SubmitButton>
          {isOpen ? "Vis svar" : isLast ? "Afslut quizzen" : "Næste spørgsmål"}
        </SubmitButton>
        {isOpen && (
          <p className="text-sm text-muted">
            Holdene kan ikke svare længere, og det rigtige svar vises på
            storskærmen.
          </p>
        )}
      </form>
    </>
  );
}

export default function QuizNightPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <PageShell title="Quizaften">
          <p className="text-sm text-muted">Henter...</p>
        </PageShell>
      }
    >
      <QuizNightControl {...props} />
    </Suspense>
  );
}
