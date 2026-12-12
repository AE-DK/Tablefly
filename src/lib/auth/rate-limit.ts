// Counts attempts in memory. That is enough because we run a single instance
// (see ARKITEKTUR.md, decision 1). The counters reset when the server restarts.
const attempts = new Map<string, { count: number; resetAt: number }>();

// Records one attempt and returns true if the key has gone over the limit
export function tooManyAttempts(key: string, max: number, windowMs: number) {
  const now = Date.now();

  // Keep the map from growing forever
  if (attempts.size > 1000) {
    for (const [k, v] of attempts) if (v.resetAt < now) attempts.delete(k);
  }

  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}

export function clearAttempts(key: string) {
  attempts.delete(key);
}
