import { notFound, redirect } from "next/navigation";
import type { Event, Membership } from "@/db/schema";
import { resolveTheme, type Theme } from "@/themes";
import { hasUnreadChat } from "./chat";
import { getEventBySlug } from "./events";
import { getViewer, isHost } from "./session";

export interface EventPageContext {
  event: Event;
  theme: Theme;
  viewer: Membership;
  isHost: boolean;
  /** New chat messages from other people since the viewer last looked. */
  unreadChat: boolean;
}

/**
 * For pages only members may see. Unknown events are 404; visitors who have not joined are sent to the
 * event's front page (which shows the join form). Call inside <Suspense> (reads cookies).
 */
export async function loadMemberPage(slug: string): Promise<EventPageContext> {
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const viewer = await getViewer(event);
  if (!viewer) redirect(`/e/${slug}`);
  return { event, theme: resolveTheme(event.type), viewer, isHost: isHost(viewer), unreadChat: await hasUnreadChat(event, viewer) };
}

/** Same, but hosts only. Everyone else gets "not found" so host tools are not discoverable. */
export async function loadHostPage(slug: string): Promise<EventPageContext> {
  const ctx = await loadMemberPage(slug);
  if (!ctx.isHost) notFound();
  return ctx;
}
