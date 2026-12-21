import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";

// Shown by notFound() in this folder. It says the same whether the quiz night does
// not exist or belongs to another venue, so nobody can find out which ids are real.
export default function QuizNightNotFound() {
  return (
    <PageShell title="Vi kan ikke finde quizaftenen">
      <div className="flex flex-col gap-6">
        <p className="text-muted">Quizaftenen findes ikke.</p>
        <div>
          <ButtonLink href="/quizzes">
            <ArrowLeftIcon />
            Tilbage til quizzer
          </ButtonLink>
        </div>
      </div>
    </PageShell>
  );
}
