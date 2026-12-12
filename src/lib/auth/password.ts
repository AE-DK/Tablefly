import argon2 from "argon2";

// argon2 puts the salt and settings inside the hash string, so one column is enough
export function hashPassword(password: string) {
  return argon2.hash(password);
}

export function verifyPassword(hash: string, password: string) {
  return argon2.verify(hash, password);
}

let dummyHash: Promise<string> | undefined;

// Used when the e-mail is unknown, so a login takes equally long either way
export async function verifyAgainstDummy(password: string) {
  dummyHash ??= argon2.hash("dummy-password");
  await argon2.verify(await dummyHash, password);
  return false;
}
