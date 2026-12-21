export const TEAM_COOKIE = "team";

// Matches what generateToken().slice(0, 32) produces. Anything else cannot be a
// real token, so we do not even ask the database.
export const TOKEN_FORMAT = /^[0-9a-f]{32}$/;
