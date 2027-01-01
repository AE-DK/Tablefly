import { and, asc, count, desc, eq, ne } from "drizzle-orm";
import { publish } from "@/lib/realtime/channels";
import { db } from "./index";
import { getQuiz } from "./quizzes";
import { answerOption, question, quiz, quizNight, team, venue } from "./schema";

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
// moved on, or it does not exist or belongs to another venue. Only a real change is
// published to the screens (src/lib/realtime), so a double click wakes them once.

// "not-found": the quiz does not exist or belongs to another venue
// "no-questions": there is nothing to play
// "not-approved": the quiz has drafts from the AI that are not approved yet (TAB-10)
// "already-active": the venue has another quiz night that is not finished
// otherwise the id of the new quiz night
export type CreateQuizNightResult =
  | "not-found"
  | "no-questions"
  | "not-approved"
  | "already-active"
  | { quizNightId: string };

// All checks before a quiz night are here. There is nothing to publish here, because
// nobody can listen to a quiz night before it exists.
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

    // The quiz page hides the start button while there are drafts, but this check is
    // the one that counts. The row lock also means no draft can be added meanwhile.
    const [anyDraft] = await tx
      .select({ id: question.id })
      .from(question)
      .where(and(eq(question.quizId, quizId), eq(question.status, "draft")))
      .limit(1);
    if (anyDraft) return "not-approved";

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
  const changed = updated.length > 0;
  if (changed) publish(quizNightId);
  return changed;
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
  const changed = updated.length > 0;
  if (changed) publish(quizNightId);
  return changed;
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
  const changed = updated.length > 0;
  if (changed) publish(quizNightId);
  return changed;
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
  const changed = updated.length > 0;
  if (changed) publish(quizNightId);
  return changed;
}

// "not-found": the quiz night does not exist or belongs to another venue
// "started": the quiz has started, so the teams may have answered. Then the quiz night
//   is history and is ended with endQuizNight instead.
// otherwise the quiz that was going to be played
export type DeleteQuizNightResult =
  | "not-found"
  | "started"
  | { quizId: string };

// TAB-89: for a quiz night that was opened by mistake. Only in the lobby, where there
// are no answers yet, because teams can only answer an open question.
export async function deleteQuizNight(
  venueId: string,
  quizNightId: string,
): Promise<DeleteQuizNightResult> {
  const result = await db.transaction(async (tx): Promise<DeleteQuizNightResult> => {
    // Locks the row, so a "Start quizzen" at the same moment waits for us and then
    // finds nothing to change
    const [found] = await tx
      .select({ status: quizNight.status, quizId: quizNight.quizId })
      .from(quizNight)
      .where(and(eq(quizNight.id, quizNightId), eq(quizNight.venueId, venueId)))
      .for("update");
    if (!found) return "not-found";
    if (found.status !== "lobby") return "started";

    // The teams belong to the teams' side (lib/db/teams.ts), but they cannot live
    // without their quiz night. Their phones' sessions follow them (cascade).
    await tx.delete(team).where(eq(team.quizNightId, quizNightId));
    await tx.delete(quizNight).where(eq(quizNight.id, quizNightId));
    return { quizId: found.quizId };
  });
  // The phones and the big screen fetch themselves again and find no quiz night
  if (typeof result !== "string") publish(quizNightId);
  return result;
}

// TAB-89: all the venue's quiz nights, newest first, with the number of teams
export function listQuizNights(venueId: string) {
  return db
    .select({
      id: quizNight.id,
      status: quizNight.status,
      createdAt: quizNight.createdAt,
      quizTitle: quiz.title,
      teamCount: count(team.id),
    })
    .from(quizNight)
    .innerJoin(quiz, eq(quizNight.quizId, quiz.id))
    // Left join, so a quiz night without teams is also in the list
    .leftJoin(team, eq(team.quizNightId, quizNight.id))
    .where(eq(quizNight.venueId, venueId))
    .groupBy(quizNight.id, quiz.title)
    .orderBy(desc(quizNight.createdAt), desc(quizNight.id));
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

/**
 * What the big screen shows: the status, the quiz's title, the venue (TAB-55) and the
 * current question with its number. question is null in "lobby" and "finished". Returns undefined if
 * the quiz night does not exist or belongs to another venue.
 *
 * correctOptionId is only set when the status is "closed". We decide that here on the
 * server, so the correct answer is never in what the browser receives while the teams
 * can still answer.
 */
export async function getQuizNightForScreen(
  venueId: string,
  quizNightId: string,
) {
  const [found] = await db
    .select({
      status: quizNight.status,
      currentQuestionId: quizNight.currentQuestionId,
      quizTitle: quiz.title,
      venue: { id: venue.id, name: venue.name },
    })
    .from(quizNight)
    .innerJoin(quiz, eq(quizNight.quizId, quiz.id))
    .innerJoin(venue, eq(quizNight.venueId, venue.id))
    .where(and(eq(quizNight.id, quizNightId), eq(quizNight.venueId, venueId)));
  if (!found) return undefined;

  const { status, quizTitle, venue: screenVenue, currentQuestionId } = found;
  if (currentQuestionId === null) {
    return { status, quizTitle, venue: screenVenue, question: null };
  }

  const questionIds = await listQuestionIds(venueId, quizNightId);
  const [current] = await db
    .select({ text: question.text })
    .from(question)
    .where(eq(question.id, currentQuestionId));
  const options = await db
    .select({
      id: answerOption.id,
      text: answerOption.text,
      isCorrect: answerOption.isCorrect,
    })
    .from(answerOption)
    .where(eq(answerOption.questionId, currentQuestionId))
    .orderBy(asc(answerOption.position));

  const correctOption = options.find((option) => option.isCorrect);
  return {
    status,
    quizTitle,
    venue: screenVenue,
    question: {
      number: questionIds.indexOf(currentQuestionId) + 1,
      total: questionIds.length,
      text: current.text,
      // isCorrect stays here on the server
      options: options.map(({ id, text }) => ({ id, text })),
      correctOptionId:
        status === "closed" && correctOption ? correctOption.id : null,
    },
  };
}

// For the realtime endpoint, which answers 404 for a quiz night that does not exist.
// It does not check the venue: the endpoint only sends a signal without data.
export async function quizNightExists(quizNightId: string) {
  const [found] = await db
    .select({ id: quizNight.id })
    .from(quizNight)
    .where(eq(quizNight.id, quizNightId));
  return found !== undefined;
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
