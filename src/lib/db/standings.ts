import { and, asc, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "./index";
import { answer, answerOption, quizNight, team } from "./schema";

// Read-only views of the teams and their answers for the quizmaster's page and the big
// screen (TAB-15, TAB-46, TAB-48, TAB-50). The tables team and answer belong to the
// teams' side: we read them here and never write to them.
//
// None of the functions check the venue. The page must have checked that the quiz
// night belongs to the logged-in user's venue before it calls them (N4): the
// quizmaster's page with requireQuizNight, the big screen with getQuizNightForScreen.

// The teams in a quiz night, in the order they joined
export async function listTeams(quizNightId: string) {
  return db
    .select({ id: team.id, name: team.name })
    .from(team)
    .where(eq(team.quizNightId, quizNightId))
    .orderBy(asc(team.createdAt), asc(team.id));
}

/**
 * Which teams have answered the current question, but not what they answered.
 * In "lobby" and "finished" there is no current question, so nobody has answered.
 *
 * correct is the number of correct answers, and it is only set when the status is
 * "closed": while the question is open it would tell the room how the answers go,
 * like correctOptionId in getQuizNightForScreen. Returns undefined if the quiz night
 * does not exist.
 */
export async function getAnswerStatus(quizNightId: string) {
  const rows = await db
    .select({
      status: quizNight.status,
      teamId: team.id,
      teamName: team.name,
      answerId: answer.id,
      isCorrect: answerOption.isCorrect,
    })
    .from(quizNight)
    // Starts from the quiz night, so we know its status even before any team joined
    .leftJoin(team, eq(team.quizNightId, quizNight.id))
    .leftJoin(
      answer,
      and(
        eq(answer.teamId, team.id),
        eq(answer.questionId, quizNight.currentQuestionId),
      ),
    )
    .leftJoin(answerOption, eq(answerOption.id, answer.answerOptionId))
    .where(eq(quizNight.id, quizNightId))
    .orderBy(asc(team.createdAt), asc(team.id));
  if (rows.length === 0) return undefined;

  const teams = rows.flatMap((row) =>
    row.teamId === null || row.teamName === null
      ? []
      : [
          {
            id: row.teamId,
            name: row.teamName,
            hasAnswered: row.answerId !== null,
          },
        ],
  );
  const status = rows[0].status;

  return {
    answered: teams.filter((t) => t.hasAnswered).length,
    total: teams.length,
    // isCorrect stays here on the server, only the count leaves
    correct:
      status === "closed"
        ? rows.filter((row) => row.isCorrect === true).length
        : null,
    teams,
  };
}

/**
 * The standings: every team with its points and its place, best first. Teams with the
 * same points are sorted by name.
 *
 * Points are the number of correct answers. They are counted from the answers every
 * time and never stored, so they cannot get out of step with the answers.
 *
 * rank is 1 + the number of teams with more points, so teams with the same points
 * share a place: 1, 1, 3. That is exactly what SQL's rank() does.
 *
 * IMPORTANT: while a question is open, the answers to it do not count. Otherwise a
 * team that has just answered correctly would move up, and anyone watching the
 * standings could tell which answer is correct before the quizmaster shows it. The
 * answers count from the moment the quizmaster clicks "Vis svar" (status "closed"),
 * which is when the big screen shows the correct answer. That also makes the
 * standings safe to show on the teams' phones.
 */
export async function getStandings(quizNightId: string) {
  const points = sql<number>`count(${answerOption.id})::int`;
  return db
    .select({
      id: team.id,
      name: team.name,
      points,
      rank: sql<number>`(rank() over (order by count(${answerOption.id}) desc))::int`,
    })
    .from(team)
    .innerJoin(quizNight, eq(quizNight.id, team.quizNightId))
    // Left joins, so a team without answers is still in the standings with 0 points
    .leftJoin(
      answer,
      and(
        eq(answer.teamId, team.id),
        // "Not (open and the current question)": leaves out the answers to the open
        // question, see the comment above
        or(
          ne(quizNight.status, "open"),
          ne(answer.questionId, quizNight.currentQuestionId),
        ),
      ),
    )
    // Only correct options are joined, so count() counts the correct answers
    .leftJoin(
      answerOption,
      and(
        eq(answerOption.id, answer.answerOptionId),
        eq(answerOption.isCorrect, true),
      ),
    )
    .where(eq(team.quizNightId, quizNightId))
    .groupBy(team.id, team.name)
    .orderBy(desc(points), asc(team.name));
}

/**
 * TAB-89: the winners of finished quiz nights, for the list of quiz nights. One query
 * for the whole list instead of getStandings for every quiz night.
 *
 * Points and places are counted as in getStandings. Only finished quiz nights are
 * included, so every answer counts. rank() gives teams with the same points the same
 * place, so a draw gives several winners, sorted by name. A quiz night where nobody
 * has any points gives every team with 0 points: the page shows that as "no points".
 *
 * The caller must only pass ids of the venue's own quiz nights (listQuizNights) (N4).
 */
export async function getWinners(quizNightIds: string[]) {
  if (quizNightIds.length === 0) return [];

  const ranked = db
    .select({
      quizNightId: team.quizNightId,
      name: team.name,
      points: sql<number>`count(${answerOption.id})::int`.as("points"),
      rank: sql<number>`(rank() over (partition by ${team.quizNightId} order by count(${answerOption.id}) desc))::int`.as(
        "rank",
      ),
    })
    .from(team)
    .innerJoin(quizNight, eq(quizNight.id, team.quizNightId))
    .leftJoin(answer, eq(answer.teamId, team.id))
    // Only correct options are joined, so count() counts the correct answers
    .leftJoin(
      answerOption,
      and(
        eq(answerOption.id, answer.answerOptionId),
        eq(answerOption.isCorrect, true),
      ),
    )
    .where(
      and(
        inArray(team.quizNightId, quizNightIds),
        eq(quizNight.status, "finished"),
      ),
    )
    .groupBy(team.id, team.quizNightId, team.name)
    .as("ranked");

  // A window function cannot be used in WHERE, so the places are filtered outside
  return db
    .select({
      quizNightId: ranked.quizNightId,
      name: ranked.name,
      points: ranked.points,
    })
    .from(ranked)
    .where(eq(ranked.rank, 1))
    .orderBy(asc(ranked.name));
}

// TAB-89: every answer in a quiz night: which team chose which option for which
// question. The page puts it together with the questions, which it already has from
// requireQuizNight (with the correct answers).
export async function listAnswers(quizNightId: string) {
  return db
    .select({
      teamId: answer.teamId,
      questionId: answer.questionId,
      optionId: answer.answerOptionId,
    })
    .from(answer)
    .innerJoin(team, eq(team.id, answer.teamId))
    .where(eq(team.quizNightId, quizNightId));
}
