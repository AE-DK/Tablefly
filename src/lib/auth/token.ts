import { createHash, randomBytes } from "node:crypto";

// Used for session cookies and activation links
export function generateToken() {
  return randomBytes(32).toString("hex");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
