import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const venue = pgTable("venue", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const staffUser = pgTable("staff_user", {
  id: uuid("id").primaryKey().defaultRandom(),
  venueId: uuid("venue_id")
    .notNull()
    .references(() => venue.id),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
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
