import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { ArrowLeftIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { PageShell } from "@/components/page-shell";
import { requireStaffUser } from "@/lib/auth/session";
import { findActiveQuizNight } from "@/lib/db/quiz-nights";
import { listQuizzes } from "@/lib/db/quizzes";
import { addQuiz } from "./actions";
import { ResetOnVisit } from "./reset-on-visit";
import { TitleForm } from "./title-form";

// The quizmaster can always find the way back to the quiz night from here
async function ActiveQuizNightLink() {
  const user = await requireStaffUser();
  const active = await findActiveQuizNight(user.venueId);
  if (!active) return null;

  return (
    <ButtonLink
      href={`/quiz-nights/${active.id}`}
      variant="primary"
      className="w-full py-2"
    >
      <span className="min-w-0 wrap-anywhere">
        Quizaften i gang: {active.quizTitle}
      </span>
    </ButtonLink>
  );
}

type SearchParams = Promise<{ deleted?: string | string[] }>;

// Shown after a quiz has been deleted (TAB-88). searchParams is runtime data, so this
// sits inside <Suspense> too.
async function DeletedNotice({ searchParams }: { searchParams: SearchParams }) {
  const { deleted } = await searchParams;
  if (deleted !== "1") return null;
  return <Notice tone="info">Quizzen er slettet.</Notice>;
}

// Reading the session cookie is runtime data, so it must sit inside <Suspense>
async function QuizList() {
  const user = await requireStaffUser();
  const quizzes = await listQuizzes(user.venueId);

  if (quizzes.length === 0) {
    return (
      <p className="text-sm text-muted">
        Du har ikke oprettet nogen quizzer endnu.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-card-border rounded-control border border-card-border">
      {quizzes.map((quiz) => (
        <li key={quiz.id}>
          <Link
            href={`/quizzes/${quiz.id}`}
            className="flex min-h-11 items-center justify-between gap-3 px-3 py-2.5 hover:bg-field focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className="min-w-0 font-medium wrap-anywhere">
              {quiz.title}
            </span>
            <span className="shrink-0 text-sm text-muted">
              {quiz.questionCount} spørgsmål
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function QuizzesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <PageShell title="Quizzer">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/overview">
            <ArrowLeftIcon />
            Tilbage til oversigten
          </ButtonLink>
          <ButtonLink href="/quiz-nights">Tidligere quizaftener</ButtonLink>
        </div>
        <Suspense fallback={null}>
          <DeletedNotice searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={null}>
          <ActiveQuizNightLink />
        </Suspense>
        <ResetOnVisit>
          <TitleForm action={addQuiz} label="Ny quiz" buttonText="Opret quiz" />
        </ResetOnVisit>
        <Suspense fallback={<p className="text-sm text-muted">Henter...</p>}>
          <QuizList />
        </Suspense>
      </div>
    </PageShell>
  );
}
