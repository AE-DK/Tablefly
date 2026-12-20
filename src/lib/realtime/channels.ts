// Realtime for a quiz night: one channel per quiz night, kept in the server's memory.
//
// We only send a signal, never data. publish() tells every screen that listens to a
// quiz night that "something has changed", and the screen then fetches its own page
// again with router.refresh(). Each page then shows only what it is allowed to show,
// and the rules for who may see what stay in one place: the server code that renders
// the page. Because the signal contains nothing, the correct answer can never leak
// out through realtime, and anyone may listen.
//
// The channels live in this one server process, so we can only run one instance
// (ARKITEKTUR decision 1 and 16). Only publish() and subscribe() are exported, so we
// can move to Redis or Postgres LISTEN/NOTIFY later without changing the callers.

type Listener = () => void;

// Map from the quiz night's id to the listeners of that quiz night.
// It is stored on globalThis, because `npm run dev` reloads changed files as new
// modules. A plain module variable would then exist in two copies, and a listener in
// the old copy would never hear a publish() from the new one.
const globalForChannels = globalThis as typeof globalThis & {
  quizNightChannels?: Map<string, Set<Listener>>;
};
const channels = (globalForChannels.quizNightChannels ??= new Map());

// Tells everyone who listens to the quiz night that its state has changed
export function publish(quizNightId: string) {
  const listeners = channels.get(quizNightId);
  if (!listeners) return;
  for (const listener of listeners) listener();
}

// Starts listening to a quiz night. Returns a function that stops again.
export function subscribe(quizNightId: string, listener: Listener) {
  let listeners = channels.get(quizNightId);
  if (!listeners) {
    listeners = new Set();
    channels.set(quizNightId, listeners);
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    // Remove the channel with its last listener, so channels of old quiz nights do
    // not pile up in memory. The check on the Set makes a second call harmless: it
    // must not delete a new channel that someone has opened since.
    if (listeners.size === 0 && channels.get(quizNightId) === listeners) {
      channels.delete(quizNightId);
    }
  };
}
