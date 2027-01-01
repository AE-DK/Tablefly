import { listAnswers, listTeams } from "@/lib/db/standings";
import type { requireQuizNight } from "../require-quiz-night";

type Question = Awaited<
  ReturnType<typeof requireQuizNight>
>["quiz"]["questions"][number];

// TAB-89: what every team answered, question by question, for a finished quiz night.
// The questions come from requireQuizNight, which has checked the venue (N4), so
// quizNightId can be used for the teams and the answers.
//
// The questions are the quiz as it is now. A quiz that is changed after it was played
// changes this view too (decision 33).
export async function TeamAnswers({
  quizNightId,
  questions,
}: {
  quizNightId: string;
  questions: Question[];
}) {
  const teams = await listTeams(quizNightId);
  if (teams.length === 0 || questions.length === 0) return null;

  // "teamId:questionId" -> the chosen option
  const answers = await listAnswers(quizNightId);
  const chosen = new Map(
    answers.map((a) => [`${a.teamId}:${a.questionId}`, a.optionId]),
  );

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-semibold">Holdenes svar</h2>
      {questions.map((question, index) => {
        const correct = question.options.find((o) => o.isCorrect);
        const rows = teams.map((team) => {
          const optionId = chosen.get(`${team.id}:${question.id}`);
          const option = question.options.find((o) => o.id === optionId);
          return { team, option };
        });
        const correctCount = rows.filter((r) => r.option?.isCorrect).length;

        return (
          <details
            key={question.id}
            className="rounded-control border border-card-border"
          >
            <summary className="flex min-h-11 cursor-pointer items-baseline justify-between gap-3 px-3 py-2.5 hover:bg-field">
              <span className="min-w-0 font-medium wrap-anywhere">
                {index + 1}. {question.text}
              </span>
              <span className="shrink-0 text-sm text-muted">
                {correctCount} af {teams.length} rigtige
              </span>
            </summary>
            <div className="flex flex-col gap-2 border-t border-card-border px-3 py-2.5 text-sm">
              <p className="wrap-anywhere">
                Rigtigt svar:{" "}
                <span className="font-semibold">{correct?.text}</span>
              </p>
              <ul className="flex flex-col gap-1">
                {rows.map(({ team, option }) => (
                  <li
                    key={team.id}
                    className="flex flex-wrap justify-between gap-x-4 border-t border-card-border pt-1"
                  >
                    <span className="wrap-anywhere">{team.name}</span>
                    {option === undefined ? (
                      <span className="text-muted">intet svar</span>
                    ) : (
                      <span
                        className={`wrap-anywhere ${option.isCorrect ? "font-semibold text-accent" : "text-danger"}`}
                      >
                        {option.isCorrect ? "✓" : "✗"} {option.text}
                        <span className="sr-only">
                          {option.isCorrect ? " (rigtigt)" : " (forkert)"}
                        </span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </details>
        );
      })}
    </section>
  );
}
