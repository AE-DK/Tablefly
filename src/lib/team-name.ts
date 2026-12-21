export const TEAM_NAME_MIN = 2;
export const TEAM_NAME_MAX = 30;

export type TeamNameResult =
  { ok: true; name: string } | { ok: false; error: string };

// A team name is shown to everyone at the big screen, so it must be short and plain.
// Unicode letters are allowed (æ, ø, å, ü ...), control characters are not.
export function parseTeamName(input: unknown): TeamNameResult {
  if (typeof input !== "string") {
    return { ok: false, error: "Skriv et holdnavn." };
  }
  // Collapse runs of whitespace so "Quiz   Kongerne" and "Quiz Kongerne" are the same
  const name = input.replace(/\s+/g, " ").trim();
  if (name.length < TEAM_NAME_MIN || name.length > TEAM_NAME_MAX) {
    return {
      ok: false,
      error: `Holdnavnet skal være mellem ${TEAM_NAME_MIN} og ${TEAM_NAME_MAX} tegn.`,
    };
  }
  if (/\p{C}/u.test(name)) {
    return { ok: false, error: "Holdnavnet må ikke indeholde specialtegn." };
  }
  return { ok: true, name };
}
