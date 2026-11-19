import { NextResponse } from "next/server";
import { getMemberByToken } from "@/server/members";
import { setSessionCookie } from "@/server/session";

/**
 * Personal magic link: /j/<token>. Signs this browser in as that guest (cookie scoped to the event)
 * and sends them to the event. Unknown or revoked links get a plain "not found", with no hint why.
 */
export async function GET(request: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const found = await getMemberByToken(token);
  if (!found) return new NextResponse("This invite link is not valid.", { status: 404 });

  await setSessionCookie(found.event.slug, token);
  return NextResponse.redirect(new URL(`/e/${found.event.slug}`, request.url));
}
