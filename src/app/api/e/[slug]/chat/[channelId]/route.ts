import { NextResponse } from "next/server";
import { z } from "zod";
import { listMessages, markChatSeen } from "@/server/chat";
import { getEventBySlug } from "@/server/events";
import { ForbiddenError, getViewer } from "@/server/session";

/** Latest messages of one channel. Members only; the event is taken from the URL and re-checked here. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string; channelId: string }> }) {
  const { slug, channelId } = await ctx.params;
  if (!z.string().uuid().safeParse(channelId).success) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const event = await getEventBySlug(slug);
  const viewer = event ? await getViewer(event) : null;
  if (!event || !viewer) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const messages = await listMessages(event, viewer, channelId);
    // The viewer has this channel open, so everything up to now counts as seen.
    await markChatSeen(viewer);
    return NextResponse.json({ messages }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: "Not found" }, { status: 404 });
    throw err;
  }
}
