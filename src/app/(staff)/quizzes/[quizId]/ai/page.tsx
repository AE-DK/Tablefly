import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { requestAiQuestions } from "../../actions";
import { LockedNotice } from "../../locked-notice";
import { requireQuiz } from "../../require-quiz";
import { ResetOnVisit } from "../../reset-on-visit";
import { AiForm } from "./ai-form";

// params and the session cookie are runtime data, so they must be read inside
// <Suspense>
async function AiRequest({ params }: { params: Promise<{ quizId: string }> }) {
  const { quizId } = await params;
  const quiz = await requireQuiz(quizId);
  const count = quiz.questions.length;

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
          <p className="text-sm text-muted">
            AI skriver spørgsmålene ud fra dine valg. De lægges{" "}
            {count > 0 ? `efter quizzens ${count} spørgsmål` : "i quizzen"} som
            udkast, og du skal godkende dem, før quizzen kan startes.
          </p>
          <ResetOnVisit>
            <AiForm action={requestAiQuestions.bind(null, quiz.id)} />
          </ResetOnVisit>
        </>
      )}
    </div>
  );
}

export default function AiRequestPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  return (
    <PageShell title="Spørgsmål fra AI">
      <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
        <AiRequest params={params} />
      </Suspense>
    </PageShell>
  );
}
