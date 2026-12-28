import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  foreignKey,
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

// drizzle-orm has no bytea type of its own; node-postgres hands bytea back as a Buffer
const bytea = customType<{ data: Buffer }>({
  dataType() {
    return "bytea";
  },
});

// Kept apart from venue so ordinary venue queries never read the image (see decision 25)
export const venueLogo = pgTable("venue_logo", {
  venueId: uuid("venue_id")
    .primaryKey()
    .references(() => venue.id, { onDelete: "cascade" }),
  contentType: text("content_type").notNull(),
  data: bytea("data").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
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

// A venue invites a quizmaster by e-mail; the invited person sets a password via the link
export const staffInvitation = pgTable(
  "staff_invitation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    venueId: uuid("venue_id")
      .notNull()
      .references(() => venue.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    // Only the hash is stored, same reason as for sessions
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [unique("staff_invitation_venue_email").on(t.venueId, t.email)],
);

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

// A link in a mail that lets someone who forgot the password choose a new one
export const passwordResetToken = pgTable("password_reset_token", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Only the hash is stored, same reason as for sessions
  tokenHash: text("token_hash").notNull().unique(),
  staffUserId: uuid("staff_user_id")
    .notNull()
    .references(() => staffUser.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
});

// A request to change e-mail. The new address only replaces the old one when the owner of
// the new address has clicked the link, so the old address works until then.
export const emailChangeToken = pgTable("email_change_token", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Only the hash is stored, same reason as for sessions
  tokenHash: text("token_hash").notNull().unique(),
  staffUserId: uuid("staff_user_id")
    .notNull()
    .references(() => staffUser.id, { onDelete: "cascade" }),
  newEmail: text("new_email").notNull(),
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

// One row is one time a quiz is played
export const quizNight = pgTable(
  "quiz_night",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Could be found through the quiz, but here we can look up the venue's active
    // quiz night directly, for example when a table scans its QR code
    venueId: uuid("venue_id")
      .notNull()
      .references(() => venue.id),
    quizId: uuid("quiz_id")
      .notNull()
      .references(() => quiz.id),
    // lobby -> open <-> closed -> finished (see quiz-nights.ts)
    status: text("status", {
      enum: ["lobby", "open", "closed", "finished"],
    }).notNull(),
    // Only set while a question is shown, so null in lobby and finished
    currentQuestionId: uuid("current_question_id").references(
      () => question.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    // Covers only the quiz nights that are not finished, so a venue can have many
    // old ones but never two active. A QR code then always leads to exactly one.
    uniqueIndex("quiz_night_one_active")
      .on(t.venueId)
      .where(sql`${t.status} <> 'finished'`),
  ],
);

// A team is one table in one quiz night. The guests never log in: the phone proves
// which team it belongs to with a random token in a cookie (see lib/db/teams.ts).
export const team = pgTable(
  "team",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    quizNightId: uuid("quiz_night_id")
      .notNull()
      .references(() => quizNight.id),
    tableId: uuid("table_id")
      .notNull()
      .references(() => venueTable.id),
    // Chosen by the team when it joins. Only a team name, never a person's name (N3).
    name: text("name").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  // One team per table per quiz night, enforced by the database so two phones
  // scanning at the same moment cannot both get in
  (t) => [
    unique().on(t.quizNightId, t.tableId),
    // Two teams must not look the same in the standings, so a name is taken
    // whatever the capital letters
    uniqueIndex("team_name_per_quiz_night").on(
      t.quizNightId,
      sql`lower(${t.name})`,
    ),
  ],
);

// One row per phone that belongs to a team: a team starts with one, and a phone that
// lost its cookie gets a new one by scanning the table's QR code again (TAB-17). The
// old phones keep working, and the team's answers stay with the team, not the phone.
export const teamSession = pgTable("team_session", {
  id: uuid("id").primaryKey().defaultRandom(),
  teamId: uuid("team_id")
    .notNull()
    .references(() => team.id, { onDelete: "cascade" }),
  // Only the hash is stored, same reason as for staff sessions
  tokenHash: text("token_hash").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// A team's answer to one question: one row per team per question, never changed
export const answer = pgTable(
  "answer",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    teamId: uuid("team_id")
      .notNull()
      .references(() => team.id),
    // Deleting a question (quiz editor) also deletes the answers to it, as it already
    // deletes the options
    questionId: uuid("question_id")
      .notNull()
      .references(() => question.id, { onDelete: "cascade" }),
    answerOptionId: uuid("answer_option_id").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    // The second answer to the same question is refused by the database, so two
    // taps at the same moment cannot give two answers (K8)
    unique().on(t.teamId, t.questionId),
    // The option must belong to the question: this key points at the unique key
    // (id, question_id) on answer_option
    foreignKey({
      columns: [t.answerOptionId, t.questionId],
      foreignColumns: [answerOption.id, answerOption.questionId],
    }).onDelete("cascade"),
  ],
);
