import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "./index";
import { getQuiz } from "./quizzes";
import { answerOption, question, quiz, quizNight } from "./schema";

// A quiz night is a small state machine, and there is one function per transition:
//
//   lobby --startQuiz--> open --closeAnswers--> closed --nextQuestion--> open ...
//                                                  (last question) --> finished
//   lobby, open or closed --endQuizNight--> finished
//
// Every transition is one conditional UPDATE: the WHERE says which state the quiz
// night must be in. The database handles two updates of the same row one at a time,
// so on a double click the first one changes the state, and the second one no longer
// matches and changes nothing. That is why we do not read the status first and check
// it in the code: two clicks could both read the old status before either had saved.
//
// The transitions return false when nothing was changed: the quiz night has already
// moved on, or it does not exist or belongs to another venue.

// "not-found": the quiz does not exist or belongs to another venue
// "no-questions": there is nothing to play
// "already-active": the venue has another quiz night that is not finished
// otherwise the id of the new quiz night
export type CreateQuizNightResult =
  | "not-found"
  | "no-questions"
  | "already-active"
  | { quizNightId: string };

// All checks before a quiz night are here, so TAB-10 can add "every question is
// approved" in the same place. TAB-15 has nothing to publish here, because nobody can
// listen to a quiz night before it exists.
export async function createQuizNight(
  venueId: string,
  quizId: string,
): Promise<CreateQuizNightResult> {
  return db.transaction(async (tx) => {
    // Changing a question locks the same row (see quizzes.ts), so nobody can delete
    // the last question between our check and the insert
    const [owned] = await tx
      .select({ id: quiz.id })
      .from(quiz)
      .where(and(eq(quiz.id, quizId), eq(quiz.venueId, venueId)))
      .for("update");
    if (!owned) return "not-found";

    const [anyQuestion] = await tx
      .select({ id: question.id })
      .from(question)
      .where(eq(question.quizId, quizId))
      .limit(1);
    if (!anyQuestion) return "no-questions";

    // The unique index quiz_night_one_active decides if the venue may have one more.
    // On a conflict nothing is inserted, and we get no row back.
    const [created] = await tx
      .insert(quizNight)
      .values({ venueId, quizId, status: "lobby" })
      .onConflictDoNothing()
      .returning({ id: quizNight.id });
    if (!created) return "already-active";

    return { quizNightId: created.id };
  });
}

// lobby -> open, with the first question
export async function startQuiz(venueId: string, quizNightId: string) {
  const [firstQuestionId] = await listQuestionIds(venueId, quizNightId);
  if (!firstQuestionId) return false;

  const updated = await db
    .update(quizNight)
    .set({ status: "open", currentQuestionId: firstQuestionId })
    .where(
      and(
        eq(quizNight.id, quizNightId),
        eq(quizNight.venueId, venueId),
        eq(quizNight.status, "lobby"),
      ),
    )
    .returning({ id: quizNight.id });
  // TAB-15: publish the new state here
  return updated.length > 0;
}

// open -> closed. questionId is the question the quizmaster was looking at. Without
// it, an old tab showing question 1 could close question 2, which is also "open".
export async function closeAnswers(
  venueId: string,
  quizNightId: string,
  questionId: string,
) {
  const updated = await db
    .update(quizNight)
    .set({ status: "closed" })
    .where(
      and(
        eq(quizNight.id, quizNightId),
        eq(quizNight.venueId, venueId),
        eq(quizNight.status, "open"),
        eq(quizNight.currentQuestionId, questionId),
      ),
    )
    .returning({ id: quizNight.id });
  // TAB-15: publish the new state here
  return updated.length > 0;
}

// closed -> open with the next question, or finished after the last one.
// questionId is the question the quizmaster was looking at, so two clicks can never
// skip a question: after the first click it is no longer the current one.
export async function nextQuestion(
  venueId: string,
  quizNightId: string,
  questionId: string,
) {
  // The questions cannot change while we use the list: the quiz is locked until the
  // quiz night is finished, and then the UPDATE below changes nothing
  const questionIds = await listQuestionIds(venueId, quizNightId);
  const index = questionIds.indexOf(questionId);
  if (index === -1) return false;
  const nextQuestionId = questionIds.at(index + 1);

  const updated = await db
    .update(quizNight)
    .set(
      nextQuestionId
        ? { status: "open", currentQuestionId: nextQuestionId }
        : { status: "finished", currentQuestionId: null },
    )
    .where(
      and(
        eq(quizNight.id, quizNightId),
        eq(quizNight.venueId, venueId),
        eq(quizNight.status, "closed"),
        eq(quizNight.currentQuestionId, questionId),
      ),
    )
    .returning({ id: quizNight.id });
  // TAB-15: publish the new state here
  return updated.length > 0;
}

// Any other state -> finished
export async function endQuizNight(venueId: string, quizNightId: string) {
  const updated = await db
    .update(quizNight)
    .set({ status: "finished", currentQuestionId: null })
    .where(
      and(
        eq(quizNight.id, quizNightId),
        eq(quizNight.venueId, venueId),
        ne(quizNight.status, "finished"),
      ),
    )
    .returning({ id: quizNight.id });
  // TAB-15: publish the new state here
  return updated.length > 0;
}

// For the quizmaster's own page: the quiz comes with the correct answers, so never
// send this to the teams. Returns undefined if the quiz night does not exist or
// belongs to another venue.
export async function getQuizNight(venueId: string, quizNightId: string) {
  const [found] = await db
    .select({
      id: quizNight.id,
      status: quizNight.status,
      currentQuestionId: quizNight.currentQuestionId,
      quizId: quizNight.quizId,
    })
    .from(quizNight)
    .where(and(eq(quizNight.id, quizNightId), eq(quizNight.venueId, venueId)));
  if (!found) return undefined;

  const playedQuiz = await getQuiz(venueId, found.quizId);
  if (!playedQuiz) return undefined;

  return {
    id: found.id,
    status: found.status,
    currentQuestionId: found.currentQuestionId,
    quiz: playedQuiz,
  };
}

/**
 * The quiz night that is going on at a venue right now, or undefined. A venue has
 * at most one, because the database allows only one that is not finished.
 *
 * For the guests' QR page (TAB-12): find the venue from the table's token, call this,
 * and create the team in the quiz night it returns. Teams can join in "lobby", "open"
 * and "closed".
 */
export async function findActiveQuizNight(venueId: string) {
  const [active] = await db
    .select({
      id: quizNight.id,
      status: quizNight.status,
      quizId: quizNight.quizId,
      quizTitle: quiz.title,
    })
    .from(quizNight)
    .innerJoin(quiz, eq(quizNight.quizId, quiz.id))
    .where(
      and(eq(quizNight.venueId, venueId), ne(quizNight.status, "finished")),
    );
  return active;
}

/**
 * What the teams may see: the status and the current question, without which answer
 * is correct. currentQuestion is null in "lobby" and "finished". Returns undefined if
 * the quiz night does not exist.
 *
 * For the team's phone (TAB-12, TAB-13): only accept an answer when the status is
 * "open" and the answer is for currentQuestion.id.
 *
 * It does not check the venue, so quizNightId must come from the team we found with
 * the cookie, and never from the client.
 */
export async function getQuizNightForTeams(quizNightId: string) {
  const [found] = await db
    .select({
      status: quizNight.status,
      questionId: question.id,
      questionText: question.text,
    })
    .from(quizNight)
    // Left join, because there is no current question in lobby and finished
    .leftJoin(question, eq(quizNight.currentQuestionId, question.id))
    .where(eq(quizNight.id, quizNightId));
  if (!found) return undefined;
  if (found.questionId === null || found.questionText === null) {
    return { status: found.status, currentQuestion: null };
  }

  const options = await db
    // Never select isCorrect here: the result is sent to the teams' phones
    .select({ id: answerOption.id, text: answerOption.text })
    .from(answerOption)
    .where(eq(answerOption.questionId, found.questionId))
    .orderBy(asc(answerOption.position));

  return {
    status: found.status,
    currentQuestion: {
      id: found.questionId,
      text: found.questionText,
      options,
    },
  };
}

// The questions of the quiz that is played, in the order they are shown. Empty if the
// quiz night does not exist or belongs to another venue.
async function listQuestionIds(venueId: string, quizNightId: string) {
  const rows = await db
    .select({ id: question.id })
    .from(question)
    .innerJoin(quizNight, eq(quizNight.quizId, question.quizId))
    .where(and(eq(quizNight.id, quizNightId), eq(quizNight.venueId, venueId)))
    .orderBy(asc(question.position));
  return rows.map((row) => row.id);
}
