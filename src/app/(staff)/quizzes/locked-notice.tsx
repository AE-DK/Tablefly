import { ButtonLink } from "@/components/button-link";
import { Notice } from "@/components/notice";

// Shown instead of everything that changes the questions, while the quiz is played
export function LockedNotice({ quizNightId }: { quizNightId: string }) {
  return (
    <div className="flex flex-col gap-3">
      <Notice tone="info">
        Quizzen er i gang, så spørgsmålene kan ikke ændres, før quizaftenen er
        slut.
      </Notice>
      <ButtonLink href={`/quiz-nights/${quizNightId}`} variant="primary">
        Gå til quizaftenen
      </ButtonLink>
    </div>
  );
}
