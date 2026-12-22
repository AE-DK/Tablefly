import { cookies } from "next/headers";

export const TEAM_COOKIE = "team";

// Matches what generateToken().slice(0, 32) produces. Anything else cannot be a
// real token, so we do not even ask the database.
export const TOKEN_FORMAT = /^[0-9a-f]{32}$/;

const COOKIE_HOURS = 24;

// Gives the phone its team token. httpOnly, so JavaScript on the page cannot read it.
export async function setTeamCookie(teamToken: string) {
  const cookieStore = await cookies();
  cookieStore.set(TEAM_COOKIE, teamToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_HOURS * 60 * 60,
    path: "/play",
  });
}
