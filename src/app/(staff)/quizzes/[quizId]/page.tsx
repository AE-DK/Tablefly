import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { saveTitle } from "../actions";
import { requireQuiz } from "../require-quiz";
import { ResetOnVisit } from "../reset-on-visit";
import { TitleForm } from "../title-form";

// params and the session cookie are runtime data, so they must be read inside
// <Suspense>
async function QuizEditor({ params }: { params: Promise<{ quizId: string }> }) {
  const { quizId } = await params;
  const quiz = await requireQuiz(quizId);

  return (
    <div className="flex flex-col gap-6">
      <ResetOnVisit>
        <TitleForm
          action={saveTitle.bind(null, quiz.id)}
          label="Titel"
          buttonText="Gem titel"
          title={quiz.title}
        />
      </ResetOnVisit>

      <h2 className="text-lg font-semibold">Spørgsmål</h2>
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
              {/* The place in the list and not question.position, which gets gaps
                  when a question is deleted */}
              <p className="font-semibold wrap-anywhere">
                {index + 1}. {question.text}
              </p>
              <ul className="flex flex-col gap-1 text-sm">
                {question.options.map((option) => (
                  <li
                    key={option.id}
                    className={`wrap-anywhere ${option.isCorrect ? "font-semibold" : "text-muted"}`}
                  >
                    {option.text}
                    {option.isCorrect && (
                      <span className="text-accent"> ✓ Rigtigt svar</span>
                    )}
                  </li>
                ))}
              </ul>
              <div>
                <ButtonLink
                  href={`/quizzes/${quiz.id}/questions/${question.id}`}
                  aria-label={`Ret spørgsmål ${index + 1}`}
                >
                  Ret
                </ButtonLink>
              </div>
            </li>
          ))}
        </ol>
      )}

      <ButtonLink href={`/quizzes/${quiz.id}/questions/new`} variant="primary">
        Tilføj spørgsmål
      </ButtonLink>
    </div>
  );
}

export default function QuizPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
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
          <QuizEditor params={params} />
        </Suspense>
      </div>
    </PageShell>
  );
}
