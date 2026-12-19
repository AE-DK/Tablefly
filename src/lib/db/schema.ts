import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const venue = pgTable("venue", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  // null until the venue has chosen or skipped (see designs.ts)
  design: text("design"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const staffUser = pgTable("staff_user", {
  id: uuid("id").primaryKey().defaultRandom(),
  venueId: uuid("venue_id")
    .notNull()
    .references(() => venue.id),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  // null until the owner of the e-mail has clicked the activation link
  emailVerifiedAt: timestamp("email_verified_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: uuid("id").primaryKey().defaultRandom(),
  // We store a hash of the cookie token, so a leaked database cannot be used to log in
  tokenHash: text("token_hash").notNull().unique(),
  staffUserId: uuid("staff_user_id")
    .notNull()
    .references(() => staffUser.id),
  expiresAt: timestamp("expires_at").notNull(),
});

export const emailVerificationToken = pgTable("email_verification_token", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Only the hash is stored, same reason as for sessions
  tokenHash: text("token_hash").notNull().unique(),
  staffUserId: uuid("staff_user_id")
    .notNull()
    .references(() => staffUser.id),
  expiresAt: timestamp("expires_at").notNull(),
});

export const venueTable = pgTable(
  "table",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    venueId: uuid("venue_id")
      .notNull()
      .references(() => venue.id),
    name: text("name").notNull(),
    // Random and unguessable: it is the only thing the QR code reveals (see ARKITEKTUR.md)
    qrToken: text("qr_token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [unique().on(t.venueId, t.name)],
);

export const quiz = pgTable("quiz", {
  id: uuid("id").primaryKey().defaultRandom(),
  venueId: uuid("venue_id")
    .notNull()
    .references(() => venue.id),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const question = pgTable("question", {
  id: uuid("id").primaryKey().defaultRandom(),
  quizId: uuid("quiz_id")
    .notNull()
    .references(() => quiz.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  // Only used for sorting: deleting a question leaves a gap in the numbers
  position: integer("position").notNull(),
  // No defaults: the code must always say where a question comes from
  status: text("status", { enum: ["draft", "approved"] }).notNull(),
  source: text("source", { enum: ["manual", "ai"] }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const answerOption = pgTable(
  "answer_option",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => question.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    // 0-3, the order the options are shown in
    position: integer("position").notNull(),
    isCorrect: boolean("is_correct").notNull(),
  },
  (t) => [
    unique().on(t.questionId, t.position),
    // Covers only the correct options, so a question can never have two of them
    uniqueIndex("answer_option_one_correct")
      .on(t.questionId)
      .where(sql`${t.isCorrect}`),
    // Needed by the future answer table: its composite foreign key
    // (answer_option_id, question_id) must point at a unique key (see CLAUDE.md)
    unique().on(t.id, t.questionId),
  ],
);
