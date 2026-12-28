import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { and, eq, gt, lt, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { session, staffUser, venue } from "@/lib/db/schema";
import { generateToken, hashToken } from "./token";

const COOKIE_NAME = "session";
const SESSION_DAYS = 7;

export async function createSession(staffUserId: string) {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  // Expired sessions are useless, so we clean them up whenever someone logs in
  await db.delete(session).where(lt(session.expiresAt, new Date()));
  await db
    .insert(session)
    .values({ tokenHash: hashToken(token), staffUserId, expiresAt });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true, // JavaScript in the browser cannot read it
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await db.delete(session).where(eq(session.tokenHash, hashToken(token)));
  }
  cookieStore.delete(COOKIE_NAME);
}

// After a password change or reset, every session that may belong to someone else must stop working
export async function deleteAllSessions(staffUserId: string) {
  await db.delete(session).where(eq(session.staffUserId, staffUserId));
}

// Used when the user changes the password while logged in: this browser stays logged in
export async function deleteOtherSessions(staffUserId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  await db
    .delete(session)
    .where(
      token
        ? and(
            eq(session.staffUserId, staffUserId),
            ne(session.tokenHash, hashToken(token)),
          )
        : eq(session.staffUserId, staffUserId),
    );
}

// cache() makes sure we only hit the database once per request
export const getCurrentStaffUser = cache(async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const [row] = await db
    .select({
      id: staffUser.id,
      email: staffUser.email,
      venueId: staffUser.venueId,
      venueName: venue.name,
      venueDesign: venue.design,
    })
    .from(session)
    .innerJoin(staffUser, eq(session.staffUserId, staffUser.id))
    .innerJoin(venue, eq(staffUser.venueId, venue.id))
    .where(
      and(
        eq(session.tokenHash, hashToken(token)),
        // The database reads the clock, not JavaScript: Next refuses new Date() in a
        // page that is rendered ahead of time (prefetch), which broke every staff page
        // in production. expires_at is stored as UTC.
        gt(session.expiresAt, sql`(now() at time zone 'utc')`),
      ),
    );
  return row ?? null;
});

// Every staff page and action starts here. The venue always comes from this
// result and never from the client (N4).
export async function requireStaffUser() {
  const user = await getCurrentStaffUser();
  if (!user) redirect("/login");
  return user;
}

// For the pages and actions meant for someone who is not logged in (login, signup, ...).
// A logged-in user is sent to the overview instead.
export async function redirectIfLoggedIn() {
  if (await getCurrentStaffUser()) redirect("/overview");
}
