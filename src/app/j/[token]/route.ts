import { NextResponse } from "next/server";
import { getMemberByToken } from "@/server/members";
import { setSessionCookie } from "@/server/session";

/**
 * Personal magic link: /j/<token>. Signs this browser in as that guest (cookie scoped to the event)
 * and sends them to the event. Unknown, revoked or replaced links get a friendly "not valid" page, with no hint why.
 */
export async function GET(request: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const found = await getMemberByToken(token);
  if (!found) return NextResponse.redirect(new URL("/invite-invalid", request.url));

  await setSessionCookie(found.event.slug, token);
  return NextResponse.redirect(new URL(`/e/${found.event.slug}`, request.url));
}
