import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/button";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { removeQuestion, saveQuestion } from "../../../actions";
import { LockedNotice } from "../../../locked-notice";
import { QuestionForm } from "../../../question-form";
import { requireQuiz } from "../../../require-quiz";
import { ResetOnVisit } from "../../../reset-on-visit";

type Params = Promise<{ quizId: string; questionId: string }>;

// params and the session cookie are runtime data, so they must be read inside
// <Suspense>
async function EditQuestion({ params }: { params: Params }) {
  const { quizId, questionId } = await params;
  const quiz = await requireQuiz(quizId);
  // We look in the venue's own quiz, so a question from another quiz is not found
  const question = quiz.questions.find((q) => q.id === questionId);
  if (!question) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <ButtonLink href={`/quizzes/${quiz.id}`}>
          <ArrowLeftIcon />
          Tilbage til quizzen
        </ButtonLink>
      </div>
      {quiz.lockedBy ? (
        <LockedNotice quizNightId={quiz.lockedBy.id} />
      ) : (
        <>
          <ResetOnVisit>
            <QuestionForm
              action={saveQuestion.bind(null, question.id)}
              question={question}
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

export default function EditQuestionPage({ params }: { params: Params }) {
  return (
    <PageShell title="Ret spørgsmål">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <EditQuestion params={params} />
      </Suspense>
    </PageShell>
  );
}
