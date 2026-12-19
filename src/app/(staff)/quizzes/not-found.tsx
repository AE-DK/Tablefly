import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";

// Shown by notFound() in this folder. It says the same whether the quiz does not
// exist or belongs to another venue, so nobody can find out which ids are real.
export default function QuizNotFound() {
  return (
    <PageShell title="Vi kan ikke finde quizzen">
      <div className="flex flex-col gap-6">
        <p className="text-muted">
          Quizzen eller spørgsmålet findes ikke. Det kan være slettet.
        </p>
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
