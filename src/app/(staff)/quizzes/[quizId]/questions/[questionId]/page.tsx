import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/button";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import {
  removeQuestion,
  requestAiFollowUp,
  saveQuestion,
} from "../../../actions";
import { LockedNotice } from "../../../locked-notice";
import { QuestionForm } from "../../../question-form";
import { requireQuiz } from "../../../require-quiz";
import { ResetOnVisit } from "../../../reset-on-visit";
import { AiFollowUpForm } from "./ai-follow-up-form";

type Params = Promise<{ quizId: string; questionId: string }>;
type SearchParams = Promise<{ ai?: string | string[] }>;

const AI_MESSAGES: Record<string, string> = {
  harder:
    "AI har gjort spørgsmålet sværere. Det er nu et udkast, som skal godkendes på quizzens side.",
  replace:
    "AI har erstattet spørgsmålet. Det er nu et udkast, som skal godkendes på quizzens side.",
};

// params, searchParams and the session cookie are runtime data, so they must be read
// inside <Suspense>
async function EditQuestion({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { quizId, questionId } = await params;
  const { ai } = await searchParams;
  const quiz = await requireQuiz(quizId);
  // We look in the venue's own quiz, so a question from another quiz is not found
  const question = quiz.questions.find((q) => q.id === questionId);
  if (!question) notFound();
  // Shown after an AI follow-up (TAB-19), only while the question is a draft, so it is
  // gone when approved. Only our own texts are shown, never text from the URL.
  const aiMessage =
    typeof ai === "string" && Object.hasOwn(AI_MESSAGES, ai) && question.status === "draft"
      ? AI_MESSAGES[ai]
      : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <ButtonLink href={`/quizzes/${quiz.id}`}>
          <ArrowLeftIcon />
          Tilbage til quizzen
        </ButtonLink>
      </div>
      {aiMessage && <Notice tone="info">{aiMessage}</Notice>}
      {quiz.lockedBy ? (
        <LockedNotice quizNightId={quiz.lockedBy.id} />
      ) : (
        <>
          <ResetOnVisit>
            {/* A new key when the question changes, so the fields show the AI's
                version, also when the quizmaster had typed in them */}
            <QuestionForm
              key={JSON.stringify(question)}
              action={saveQuestion.bind(null, question.id)}
              question={question}
            />
          </ResetOnVisit>
          <ResetOnVisit>
            <AiFollowUpForm
              action={requestAiFollowUp.bind(null, quiz.id, question.id)}
            />
          </ResetOnVisit>
          <form action={removeQuestion.bind(null, question.id)}>
            <Button variant="secondary" className="w-full">
              Slet spørgsmål
            </Button>
          </form>
        </>
      )}
    </div>
  );
}

export default function EditQuestionPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <PageShell title="Ret spørgsmål">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <EditQuestion params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}
