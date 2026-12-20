import { quizNightExists } from "@/lib/db/quiz-nights";
import { isUuid } from "@/lib/quiz/is-uuid";
import { subscribe } from "@/lib/realtime/channels";

// Server-Sent Events for one quiz night: the screens open this with EventSource, and
// we send "data: changed" every time the quiz night changes (see channels.ts).
//
// There is no `export const runtime = "nodejs"`: it must run on Node, because the
// channels are in this server's memory, but Node is the default, and with
// cacheComponents Next does not allow the runtime option at all.
//
// No login is needed, because the teams' phones listen too, and they are not logged
// in. That is safe: the signal contains no data, and every page still checks on the
// server what it may show when it fetches itself again.

// Cloudflare closes a connection after about 100 seconds without data, so we send a
// comment line well before that. EventSource ignores comments.
const HEARTBEAT_MS = 25_000;

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/events/[quizNightId]">,
) {
  const { quizNightId } = await ctx.params;
  if (!isUuid(quizNightId) || !(await quizNightExists(quizNightId))) {
    return new Response("Not found", { status: 404 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text));

      // Sent at once, so the browser knows that the connection is open
      send(": connected\n\n");
      const unsubscribe = subscribe(quizNightId, () => send("data: changed\n\n"));
      const heartbeat = setInterval(() => send(": ping\n\n"), HEARTBEAT_MS);

      // The browser closed the tab or lost the connection: stop listening, so the
      // channel can be removed
      request.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe();
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      // no-transform: `next start` gzips responses, and gzip would hold our small
      // messages back until its buffer is full. Next's compression skips a response
      // whose Cache-Control says no-transform.
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
