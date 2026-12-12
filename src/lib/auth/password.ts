import argon2 from "argon2";

// argon2 puts the salt and settings inside the hash string, so one column is enough
export function hashPassword(password: string) {
  return argon2.hash(password);
}

export function verifyPassword(hash: string, password: string) {
  return argon2.verify(hash, password);
}
