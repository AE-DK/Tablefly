import { and, eq, sql } from "drizzle-orm";
import { publish } from "@/lib/realtime/channels";
import { db } from "./index";
import { answer } from "./schema";

// "saved": the answer is stored
// "already-answered": the team has already answered this question
// "not-open": the question is not the current one, the answers are closed, or the
//   option does not belong to the question
export type SubmitAnswerResult = "saved" | "already-answered" | "not-open";

/**
 * Stores a team's answer. It is one statement, so the checks and the insert cannot be
 * split by something else happening in between:
 *  - the quiz night must be "open" and questionId must be its current question (so
 *    nobody answers an old question or answers after the quizmaster closed)
 *  - the option must belong to that question
 *  - the team may only answer a question once (unique key on team and question)
 *
 * teamId and quizNightId must come from the team we found with the cookie, never from
 * the client. Only questionId and optionId come from the form.
 */
export async function submitAnswer(
  team: { id: string; quizNightId: string },
  questionId: string,
  optionId: string,
): Promise<SubmitAnswerResult> {
  const inserted = await db.execute<{ id: string }>(sql`
    insert into answer (team_id, question_id, answer_option_id)
    select ${team.id}::uuid, qn.current_question_id, ao.id
    from quiz_night qn
    join answer_option ao on ao.question_id = qn.current_question_id
    where qn.id = ${team.quizNightId}::uuid
      and qn.status = 'open'
      and qn.current_question_id = ${questionId}::uuid
      and ao.id = ${optionId}::uuid
    on conflict do nothing
    returning id
  `);

  if (inserted.rows.length > 0) {
    // N6: the quizmaster's page and the big screen follow within a second
    publish(team.quizNightId);
    return "saved";
  }
  return (await findAnswer(team.id, questionId)) === undefined
    ? "not-open"
    : "already-answered";
}

// The option a team chose for a question, or undefined if it has not answered
export async function findAnswer(teamId: string, questionId: string) {
  const [row] = await db
    .select({ optionId: answer.answerOptionId })
    .from(answer)
    .where(and(eq(answer.teamId, teamId), eq(answer.questionId, questionId)));
  return row?.optionId;
}
