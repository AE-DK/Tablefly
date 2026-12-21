import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { saveNewQuestion } from "../../../actions";
import { LockedNotice } from "../../../locked-notice";
import { QuestionForm } from "../../../question-form";
import { requireQuiz } from "../../../require-quiz";
import { ResetOnVisit } from "../../../reset-on-visit";

// params and the session cookie are runtime data, so they must be read inside
// <Suspense>
async function NewQuestion({ params }: { params: Promise<{ quizId: string }> }) {
  const { quizId } = await params;
  const quiz = await requireQuiz(quizId);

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
        <ResetOnVisit>
          <QuestionForm action={saveNewQuestion.bind(null, quiz.id)} />
        </ResetOnVisit>
      )}
    </div>
  );
}

export default function NewQuestionPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  return (
    <PageShell title="Nyt spørgsmål">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <NewQuestion params={params} />
      </Suspense>
    </PageShell>
  );
}
