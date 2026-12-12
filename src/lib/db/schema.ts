import {
  pgTable,
  text,
  timestamp,
  unique,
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
