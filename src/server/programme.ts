import { and, count, eq, max } from "drizzle-orm";
import { getDb } from "@/db";
import { subEvents, type Event } from "@/db/schema";
import type { SubEventInput } from "@/lib/validation";
import { isThemeKey, resolveTheme } from "@/themes";
import { ForbiddenError } from "./session";

const MAX_SUB_EVENTS = 30;

/** Add a programme item (mehndi, a conference session, a trip day). Hosts only; the caller checks the role. */
export async function addSubEvent(event: Event, input: SubEventInput): Promise<void> {
  const db = getDb();
  const [{ n }] = await db.select({ n: count() }).from(subEvents).where(eq(subEvents.eventId, event.id));
  if (n >= MAX_SUB_EVENTS) throw new ForbiddenError("That is the maximum number of programme items");

  // A theme override only counts if it is a real theme of this event's own type (e.g. barat for a shadi).
  const themeKey =
    input.themeKey && isThemeKey(input.themeKey) && resolveTheme(event.type, input.themeKey).key === input.themeKey
      ? input.themeKey
      : null;

  const [{ top }] = await db.select({ top: max(subEvents.position) }).from(subEvents).where(eq(subEvents.eventId, event.id));
  await db.insert(subEvents).values({
    eventId: event.id,
    name: input.name,
    themeKey,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    description: input.description,
    position: (top ?? -1) + 1,
  });
}

/** Removing an item also removes its chat channel; its photos stay in the event, just without an album. */
export async function removeSubEvent(event: Event, subEventId: string): Promise<void> {
  await getDb().delete(subEvents).where(and(eq(subEvents.id, subEventId), eq(subEvents.eventId, event.id)));
}
