import { and, asc, count, desc, eq, max, ne } from "drizzle-orm";
import { shuffleOptions } from "@/lib/quiz/shuffle-options";
import type { QuestionInput } from "@/lib/quiz/validate-question";
import { db } from "./index";
import { answerOption, question, quiz, quizNight } from "./schema";

// The type of the "tx" object that db.transaction() gives us
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// What we answer when somebody wants to change the questions of a quiz:
// "not-found": the quiz or question does not exist or belongs to another venue
// "locked": the quiz is being played right now, so its questions cannot change
// otherwise the change is allowed, and we give the id of the quiz
export type QuestionChangeResult =
  | "not-found"
  | "locked"
  | { quizId: string };

export function listQuizzes(venueId: string) {
  return db
    .select({
      id: quiz.id,
      title: quiz.title,
      questionCount: count(question.id),
    })
    .from(quiz)
    // Left join, so a quiz without questions is also in the list
    .leftJoin(question, eq(question.quizId, quiz.id))
    .where(eq(quiz.venueId, venueId))
    .groupBy(quiz.id)
    .orderBy(desc(quiz.createdAt));
}

export async function createQuiz(venueId: string, title: string) {
  const [created] = await db
    .insert(quiz)
    .values({ venueId, title })
    .returning({ id: quiz.id });
  return created.id;
}

// Returns undefined if the quiz does not exist or belongs to another venue
export async function getQuiz(venueId: string, quizId: string) {
  const [found] = await db
    .select({ id: quiz.id, title: quiz.title })
    .from(quiz)
    .where(and(eq(quiz.id, quizId), eq(quiz.venueId, venueId)));
  if (!found) return undefined;

  const questions = await db
    .select({
      id: question.id,
      text: question.text,
      status: question.status,
      source: question.source,
    })
    .from(question)
    .where(eq(question.quizId, quizId))
    .orderBy(asc(question.position));

  const options = await db
    .select({
      id: answerOption.id,
      questionId: answerOption.questionId,
      text: answerOption.text,
      isCorrect: answerOption.isCorrect,
    })
    .from(answerOption)
    .innerJoin(question, eq(answerOption.questionId, question.id))
    .where(eq(question.quizId, quizId))
    .orderBy(asc(answerOption.position));

  return {
    ...found,
    questions: questions.map((q) => ({
      ...q,
      options: options.filter((o) => o.questionId === q.id),
    })),
  };
}

// Returns false if the quiz does not exist or belongs to another venue
export async function renameQuiz(
  venueId: string,
  quizId: string,
  title: string,
) {
  const updated = await db
    .update(quiz)
    .set({ title, updatedAt: new Date() })
    .where(and(eq(quiz.id, quizId), eq(quiz.venueId, venueId)))
    .returning({ id: quiz.id });
  return updated.length > 0;
}

// "not-found": the quiz does not exist or belongs to another venue
// "locked": the quiz is being played right now
// "played": the quiz has been played, and its results are kept (decision 33)
export type DeleteQuizResult = "not-found" | "locked" | "played" | "deleted";

// A quiz that has been played cannot be deleted: the standings are counted from the
// answers, and the answers are deleted with the questions. Deleting the quiz would
// therefore delete the results of its quiz nights (decision 33).
export async function deleteQuiz(
  venueId: string,
  quizId: string,
): Promise<DeleteQuizResult> {
  return db.transaction(async (tx) => {
    // Locks the same row as createQuizNight, so no quiz night can start while we
    // delete, and we never delete a quiz that has just been started
    const [owned] = await tx
      .select({ id: quiz.id })
      .from(quiz)
      .where(and(eq(quiz.id, quizId), eq(quiz.venueId, venueId)))
      .for("update");
    if (!owned) return "not-found";

    const nights = await tx
      .select({ status: quizNight.status })
      .from(quizNight)
      .where(eq(quizNight.quizId, quizId));
    if (nights.some((night) => night.status !== "finished")) return "locked";
    if (nights.length > 0) return "played";

    // The questions and their options follow the quiz (cascade in the schema)
    await tx.delete(quiz).where(eq(quiz.id, quizId));
    return "deleted";
  });
}

// Only a help for the quiz page, so it can explain why there is no delete button.
// deleteQuiz is the check that counts. Does not check the venue: call it after
// requireQuiz.
export async function hasBeenPlayed(quizId: string) {
  const [found] = await db
    .select({ id: quizNight.id })
    .from(quizNight)
    .where(eq(quizNight.quizId, quizId))
    .limit(1);
  return found !== undefined;
}

// Adds a question written by the quizmaster at the end of the quiz
export async function addQuestion(
  venueId: string,
  quizId: string,
  input: QuestionInput,
): Promise<QuestionChangeResult> {
  return db.transaction(async (tx) => {
    const result = await prepareQuestionChange(tx, venueId, quizId);
    if (result === "not-found" || result === "locked") return result;

    // The quizmaster wrote it, so there is nothing to approve
    await insertQuestions(tx, quizId, [input], "manual", "approved");
    return result;
  });
}

// Adds questions from the AI at the end of the quiz, all in one transaction, so either
// every question is saved or none. They are drafts until the quizmaster approves them
// (TAB-10). This is the only way AI questions are saved, so the shuffle is here: then
// no caller can forget it.
export async function addAiQuestions(
  venueId: string,
  quizId: string,
  questions: QuestionInput[],
): Promise<QuestionChangeResult> {
  return db.transaction(async (tx) => {
    const result = await prepareQuestionChange(tx, venueId, quizId);
    if (result === "not-found" || result === "locked") return result;

    await insertQuestions(tx, quizId, questions.map(shuffleOptions), "ai", "draft");
    return result;
  });
}

// Changing a draft with updateQuestion does not approve it. Only these two do.
export async function approveQuestion(
  venueId: string,
  questionId: string,
): Promise<QuestionChangeResult> {
  return db.transaction(async (tx) => {
    const quizId = await findQuizOfQuestion(tx, questionId);
    if (!quizId) return "not-found";
    const result = await prepareQuestionChange(tx, venueId, quizId);
    if (result === "not-found" || result === "locked") return result;

    await tx
      .update(question)
      .set({ status: "approved" })
      .where(eq(question.id, questionId));
    return result;
  });
}

export async function approveAllQuestions(
  venueId: string,
  quizId: string,
): Promise<QuestionChangeResult> {
  return db.transaction(async (tx) => {
    const result = await prepareQuestionChange(tx, venueId, quizId);
    if (result === "not-found" || result === "locked") return result;

    await tx
      .update(question)
      .set({ status: "approved" })
      .where(and(eq(question.quizId, quizId), eq(question.status, "draft")));
    return result;
  });
}

export async function updateQuestion(
  venueId: string,
  questionId: string,
  input: QuestionInput,
): Promise<QuestionChangeResult> {
  return db.transaction(async (tx) => {
    const quizId = await findQuizOfQuestion(tx, questionId);
    if (!quizId) return "not-found";
    const result = await prepareQuestionChange(tx, venueId, quizId);
    if (result === "not-found" || result === "locked") return result;

    await writeQuestion(tx, questionId, input);
    return result;
  });
}

// TAB-19: the AI's new version of a question takes its place. The question stays where
// it is in the quiz, but becomes an AI draft, also if it was approved or written by the
// quizmaster: then the quiz cannot start before it is approved again (TAB-10).
export async function replaceQuestionWithAi(
  venueId: string,
  questionId: string,
  input: QuestionInput,
): Promise<QuestionChangeResult> {
  return db.transaction(async (tx) => {
    const quizId = await findQuizOfQuestion(tx, questionId);
    if (!quizId) return "not-found";
    const result = await prepareQuestionChange(tx, venueId, quizId);
    if (result === "not-found" || result === "locked") return result;

    await writeQuestion(tx, questionId, shuffleOptions(input));
    await tx
      .update(question)
      .set({ source: "ai", status: "draft" })
      .where(eq(question.id, questionId));
    return result;
  });
}

// The answer options are deleted with the question (cascade in the schema)
export async function deleteQuestion(
  venueId: string,
  questionId: string,
): Promise<QuestionChangeResult> {
  return db.transaction(async (tx) => {
    const quizId = await findQuizOfQuestion(tx, questionId);
    if (!quizId) return "not-found";
    const result = await prepareQuestionChange(tx, venueId, quizId);
    if (result === "not-found" || result === "locked") return result;

    await tx.delete(question).where(eq(question.id, questionId));
    return result;
  });
}

// Every change to the questions of a quiz starts here. "for update" locks the quiz row
// until the transaction is done, and that does two jobs:
// - two questions added at the same time cannot get the same position
// - createQuizNight locks the same row, so a quiz night cannot start while we are
//   changing a question
async function prepareQuestionChange(
  tx: Transaction,
  venueId: string,
  quizId: string,
): Promise<QuestionChangeResult> {
  const [owned] = await tx
    .select({ id: quiz.id })
    .from(quiz)
    .where(and(eq(quiz.id, quizId), eq(quiz.venueId, venueId)))
    .for("update");
  if (!owned) return "not-found";

  const [activeQuizNight] = await tx
    .select({ id: quizNight.id })
    .from(quizNight)
    .where(and(eq(quizNight.quizId, quizId), ne(quizNight.status, "finished")));
  if (activeQuizNight) return "locked";

  await tx
    .update(quiz)
    .set({ updatedAt: new Date() })
    .where(eq(quiz.id, quizId));
  return { quizId };
}

// Puts the questions after the last one in the quiz. Only call it after
// prepareQuestionChange, which locks the quiz, so two calls cannot get the same position.
async function insertQuestions(
  tx: Transaction,
  quizId: string,
  questions: QuestionInput[],
  source: "manual" | "ai",
  status: "draft" | "approved",
) {
  const [last] = await tx
    .select({ position: max(question.position) })
    .from(question)
    .where(eq(question.quizId, quizId));
  // max() is null when the quiz has no questions yet
  const first = last.position === null ? 0 : last.position + 1;

  for (const [index, input] of questions.entries()) {
    const [created] = await tx
      .insert(question)
      .values({ quizId, text: input.text, position: first + index, source, status })
      .returning({ id: question.id });

    await tx.insert(answerOption).values(
      input.options.map((option, position) => ({
        questionId: created.id,
        text: option.text,
        position,
        isCorrect: option.isCorrect,
      })),
    );
  }
}

// Writes the text and the four options of a question that exists. Only call it after
// prepareQuestionChange. Does not change status or source.
async function writeQuestion(
  tx: Transaction,
  questionId: string,
  input: QuestionInput,
) {
  await tx
    .update(question)
    .set({ text: input.text })
    .where(eq(question.id, questionId));

  // Make all four options wrong before we mark the correct one. Otherwise there
  // could be two correct answers for a moment, and the unique index rejects that.
  await tx
    .update(answerOption)
    .set({ isCorrect: false })
    .where(eq(answerOption.questionId, questionId));

  // Update the rows instead of replacing them, so the ids stay the same:
  // the teams' answers will point at them
  for (const [position, option] of input.options.entries()) {
    await tx
      .update(answerOption)
      .set({ text: option.text, isCorrect: option.isCorrect })
      .where(
        and(
          eq(answerOption.questionId, questionId),
          eq(answerOption.position, position),
        ),
      );
  }
}

// Does not check the venue: prepareQuestionChange does that for the quiz we find
async function findQuizOfQuestion(tx: Transaction, questionId: string) {
  const [found] = await tx
    .select({ quizId: question.quizId })
    .from(question)
    .where(eq(question.id, questionId));
  return found?.quizId;
}
