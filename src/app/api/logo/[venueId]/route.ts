import { findVenueLogo } from "@/lib/db/venue";
import { isUuid } from "@/lib/quiz/is-uuid";

// A venue's logo. It needs no login, because the teams' phones and the big screen show
// it and are not logged in. The id is in the address, but it only picks which logo to
// show: nothing else about the venue can be read here.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/logo/[venueId]">,
) {
  const { venueId } = await ctx.params;
  if (!isUuid(venueId)) return new Response("Not found", { status: 404 });

  const logo = await findVenueLogo(venueId);
  if (!logo) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(logo.data), {
    headers: {
      "Content-Type": logo.contentType,
      // The pages add a version to the address, so a new logo gets a new address
      "Cache-Control": "public, max-age=3600",
      // The browser must use the type above and never guess from the content
      "X-Content-Type-Options": "nosniff",
    },
  });
}
