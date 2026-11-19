import { NextResponse } from "next/server";
import { getEventBySlug } from "@/server/events";
import { listPhotos } from "@/server/photos";
import { getViewer } from "@/server/session";

/** JSON feed for the live slideshow wall. Members only; signed URLs expire after an hour. */
export async function GET(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const event = await getEventBySlug(slug);
  const viewer = event ? await getViewer(event) : null;
  if (!event || !viewer) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const limit = Math.min(Number(new URL(request.url).searchParams.get("limit")) || 60, 120);
  const photos = await listPhotos(event, viewer, { limit });
  return NextResponse.json({ photos }, { headers: { "Cache-Control": "private, no-store" } });
}
