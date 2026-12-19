import { and, asc, count, desc, eq, max } from "drizzle-orm";
import type { QuestionInput } from "@/lib/quiz/validate-question";
import { db } from "./index";
import { answerOption, question, quiz } from "./schema";

// The type of the "tx" object that db.transaction() gives us
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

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
    .select({ id: question.id, text: question.text })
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

// Adds a question written by the quizmaster at the end of the quiz.
// Returns false if the quiz does not exist or belongs to another venue.
export async function addQuestion(
  venueId: string,
  quizId: string,
  input: QuestionInput,
) {
  return db.transaction(async (tx) => {
    // This update does two jobs. It checks that the venue owns the quiz, and it
    // locks the quiz row until we are done, so two questions added at the same
    // time cannot get the same position.
    const [owned] = await tx
      .update(quiz)
      .set({ updatedAt: new Date() })
      .where(and(eq(quiz.id, quizId), eq(quiz.venueId, venueId)))
      .returning({ id: quiz.id });
    if (!owned) return false;

    const [last] = await tx
      .select({ position: max(question.position) })
      .from(question)
      .where(eq(question.quizId, quizId));

    const [created] = await tx
      .insert(question)
      .values({
        quizId,
        text: input.text,
        // max() is null when the quiz has no questions yet
        position: last.position === null ? 0 : last.position + 1,
        // The quizmaster wrote it, so there is nothing to approve
        source: "manual",
        status: "approved",
      })
      .returning({ id: question.id });

    await tx.insert(answerOption).values(
      input.options.map((option, position) => ({
        questionId: created.id,
        text: option.text,
        position,
        isCorrect: option.isCorrect,
      })),
    );
    return true;
  });
}

// Returns the id of the quiz, or undefined if the question does not exist or
// belongs to another venue
export async function updateQuestion(
  venueId: string,
  questionId: string,
  input: QuestionInput,
) {
  return db.transaction(async (tx) => {
    const quizId = await touchQuizOfQuestion(tx, venueId, questionId);
    if (!quizId) return undefined;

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
    return quizId;
  });
}

// The answer options are deleted with the question (cascade in the schema).
// Returns the id of the quiz, or undefined if the question does not exist or
// belongs to another venue.
export async function deleteQuestion(venueId: string, questionId: string) {
  return db.transaction(async (tx) => {
    const quizId = await touchQuizOfQuestion(tx, venueId, questionId);
    if (!quizId) return undefined;

    await tx.delete(question).where(eq(question.id, questionId));
    return quizId;
  });
}

// Finds the quiz through the question and sets updated_at. Like in addQuestion,
// the update both checks that the venue owns the quiz and locks the row.
async function touchQuizOfQuestion(
  tx: Transaction,
  venueId: string,
  questionId: string,
) {
  const [owned] = await tx
    .update(quiz)
    .set({ updatedAt: new Date() })
    .from(question)
    .where(
      and(
        eq(question.id, questionId),
        eq(question.quizId, quiz.id),
        eq(quiz.venueId, venueId),
      ),
    )
    .returning({ id: quiz.id });
  return owned?.id;
}
