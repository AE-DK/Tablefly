"use client";

import { useEffect, useEffectEvent } from "react";

// How long we wait before we open a new connection after EventSource has given up
const RETRY_AFTER_MS = 5_000;

/**
 * Listens to a quiz night's realtime channel and calls onChange every time the quiz
 * night has changed. The signal contains no data, so onChange must fetch what it
 * needs itself. On a page, use <LiveRefresh>, which does exactly that.
 *
 * onChange is also called every time the connection opens, the first time too. Then a
 * screen that has been away (a phone with the screen turned off, a server restart, or
 * the gap between the page being made and the connection being opened) catches up on
 * what it missed.
 */
export function useQuizNightEvents(quizNightId: string, onChange: () => void) {
  // Always calls the newest onChange, without opening a new connection when the
  // function changes
  const handleChange = useEffectEvent(onChange);

  useEffect(() => {
    let source: EventSource;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    function connect() {
      source = new EventSource(`/api/events/${quizNightId}`);
      source.onopen = () => handleChange();
      source.onmessage = () => handleChange();
      source.onerror = () => {
        // After a network error EventSource reconnects by itself, and readyState is
        // CONNECTING. But if the server answers with anything other than 200, it
        // gives up for good, and readyState is CLOSED. That happens when the proxy in
        // front of the app answers 502 while Dokploy restarts it, so we open a new
        // connection ourselves a little later.
        if (source.readyState === EventSource.CLOSED) {
          retryTimer = setTimeout(connect, RETRY_AFTER_MS);
        }
      };
    }

    connect();
    // The page is closed, hidden or shows another quiz night: stop listening
    return () => {
      clearTimeout(retryTimer);
      source.close();
    };
  }, [quizNightId]);
}
