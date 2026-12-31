import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { hasBeenPlayed } from "@/lib/db/quizzes";
import { openQuizNight } from "../../quiz-nights/actions";
import { ConfirmButton } from "../../quiz-nights/confirm-button";
import { SubmitButton } from "../../quiz-nights/submit-button";
import {
  approveAllQuestionsAction,
  approveQuestionAction,
  removeQuiz,
  saveTitle,
} from "../actions";
import { LockedNotice } from "../locked-notice";
import { OptionList } from "../option-list";
import { requireQuiz } from "../require-quiz";
import { ResetOnVisit } from "../reset-on-visit";
import { TitleForm } from "../title-form";

type Quiz = Awaited<ReturnType<typeof requireQuiz>>;
type Params = Promise<{ quizId: string }>;
type SearchParams = Promise<{ ai?: string | string[] }>;

function countDrafts(quiz: Quiz) {
  return quiz.questions.filter((q) => q.status === "draft").length;
}

// Start a quiz night with this quiz, or the reason why it is not possible
function QuizNightSection({ quiz }: { quiz: Quiz }) {
  if (quiz.lockedBy) return <LockedNotice quizNightId={quiz.lockedBy.id} />;

  if (quiz.activeQuizNight) {
    return (
      <div className="flex flex-col gap-3">
        <Notice tone="info">
          Der er allerede en quizaften i gang med en anden quiz:{" "}
          {quiz.activeQuizNight.quizTitle}
        </Notice>
        <ButtonLink href={`/quiz-nights/${quiz.activeQuizNight.id}`}>
          Gå til quizaftenen
        </ButtonLink>
      </div>
    );
  }

  if (quiz.questions.length === 0) {
    return (
      <p className="text-sm text-muted">
        Tilføj mindst ét spørgsmål, før du kan starte en quizaften.
      </p>
    );
  }

  // Only a help: createQuizNight is the check that counts (TAB-35)
  const drafts = countDrafts(quiz);
  if (drafts > 0) {
    return (
      <p className="text-sm text-muted">
        Godkend alle spørgsmål, før du kan starte en quizaften ({drafts}{" "}
        mangler).
      </p>
    );
  }

  return (
    <form action={openQuizNight.bind(null, quiz.id)}>
      <SubmitButton>Start en quizaften</SubmitButton>
    </form>
  );
}

// TAB-88. While the quiz is being played there is nothing here: LockedNotice at the
// top already explains it. Only a help: deleteQuiz is the check that counts.
async function DeleteQuizSection({ quiz }: { quiz: Quiz }) {
  if (quiz.lockedBy) return null;

  return (
    <div className="border-t border-card-border pt-6">
      {(await hasBeenPlayed(quiz.id)) ? (
        <p className="text-sm text-muted">
          Quizzen er blevet spillet og kan ikke slettes, fordi resultaterne
          gemmes.
        </p>
      ) : (
        <ResetOnVisit>
          <ConfirmButton
            action={removeQuiz.bind(null, quiz.id)}
            label="Slet quiz"
            warning="Quizzen og alle dens spørgsmål slettes. Det kan ikke fortrydes."
            confirmLabel="Ja, slet quizzen"
          />
        </ResetOnVisit>
      )}
    </div>
  );
}

// Shown after the AI page has added questions (?ai=8). Only while there are drafts,
// so it is gone when they are approved. The number comes from the URL, so we only
// accept 1-20 and never show other text from it.
function AiAddedNotice({ quiz, ai }: { quiz: Quiz; ai: string | string[] | undefined }) {
  const added = typeof ai === "string" && /^\d+$/.test(ai) ? Number(ai) : 0;
  if (added < 1 || added > 20 || countDrafts(quiz) === 0) return null;
  return (
    <Notice tone="info">
      {added} spørgsmål fra AI er tilføjet som udkast. Godkend dem, før quizzen
      kan startes.
    </Notice>
  );
}

// Where a question comes from. A manual question has no label.
function SourceLabel({ status, source }: Quiz["questions"][number]) {
  if (status === "draft") {
    return (
      <span className="self-start rounded-control bg-accent/10 px-2 py-0.5 text-xs font-semibold text-ink">
        Udkast fra AI
      </span>
    );
  }
  if (source === "ai") {
    return <span className="self-start text-xs text-muted">Fra AI</span>;
  }
  return null;
}

// params, searchParams and the session cookie are runtime data, so they must be read
// inside <Suspense>
async function QuizEditor({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { quizId } = await params;
  const { ai } = await searchParams;
  const quiz = await requireQuiz(quizId);
  const drafts = countDrafts(quiz);

  return (
    <div className="flex flex-col gap-6">
      <AiAddedNotice quiz={quiz} ai={ai} />
      <ResetOnVisit>
        <TitleForm
          action={saveTitle.bind(null, quiz.id)}
          label="Titel"
          buttonText="Gem titel"
          title={quiz.title}
        />
      </ResetOnVisit>

      <h2 className="text-lg font-semibold">Quizaften</h2>
      <QuizNightSection quiz={quiz} />

      <h2 className="text-lg font-semibold">Spørgsmål</h2>
      {drafts > 0 && !quiz.lockedBy && (
        <form action={approveAllQuestionsAction.bind(null, quiz.id)}>
          <SubmitButton>Godkend alle ({drafts})</SubmitButton>
        </form>
      )}
      {quiz.questions.length === 0 ? (
        <p className="text-sm text-muted">
          Quizzen har ingen spørgsmål endnu.
        </p>
      ) : (
        <ol className="flex flex-col gap-3">
          {quiz.questions.map((question, index) => (
            <li
              key={question.id}
              className="flex flex-col gap-3 rounded-control border border-card-border p-3"
            >
              <SourceLabel {...question} />
              {/* The place in the list and not question.position, which gets gaps
                  when a question is deleted */}
              <p className="font-semibold wrap-anywhere">
                {index + 1}. {question.text}
              </p>
              <OptionList options={question.options} />
              {!quiz.lockedBy && (
                <div className="flex flex-wrap gap-2">
                  <ButtonLink
                    href={`/quizzes/${quiz.id}/questions/${question.id}`}
                    aria-label={`Ret spørgsmål ${index + 1}`}
                  >
                    Ret
                  </ButtonLink>
                  {question.status === "draft" && (
                    <form action={approveQuestionAction.bind(null, question.id)}>
                      <SubmitButton className="">
                        <span aria-hidden>Godkend</span>
                        <span className="sr-only">
                          Godkend spørgsmål {index + 1}
                        </span>
                      </SubmitButton>
                    </form>
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      {!quiz.lockedBy && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink
            href={`/quizzes/${quiz.id}/questions/new`}
            variant="primary"
            className="sm:flex-1"
          >
            Tilføj spørgsmål
          </ButtonLink>
          <ButtonLink href={`/quizzes/${quiz.id}/ai`} className="sm:flex-1">
            Få spørgsmål fra AI
          </ButtonLink>
        </div>
      )}

      <DeleteQuizSection quiz={quiz} />
    </div>
  );
}

export default function QuizPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <PageShell title="Ret quiz">
      <div className="flex flex-col gap-6">
        <div>
          <ButtonLink href="/quizzes">
            <ArrowLeftIcon />
            Tilbage til quizzer
          </ButtonLink>
        </div>
        <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
          <QuizEditor params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </PageShell>
  );
}
