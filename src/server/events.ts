import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { events, memberships, subEvents, type Event, type SubEvent } from "@/db/schema";
import { generateAvatar } from "@/lib/avatar";
import { DEFAULT_SUB_EVENTS } from "@/lib/defaults";
import { isValidSlug, newEventSlug, newInviteToken } from "@/lib/ids";
import type { CreateEventInput } from "@/lib/validation";
import { THEMES, type EventType } from "@/themes";

const UNIQUE_VIOLATION = "23505";

function isUniqueViolation(err: unknown): boolean {
  let e: unknown = err;
  // drizzle wraps driver errors; walk the cause chain.
  while (e && typeof e === "object") {
    if ((e as { code?: string }).code === UNIQUE_VIOLATION) return true;
    e = (e as { cause?: unknown }).cause;
  }
  return false;
}

/**
 * Create an event, its default sub-events and the owner's membership in one transaction.
 * Returns the owner's personal invite token (the host's magic link).
 */
export async function createEvent(input: CreateEventInput): Promise<{ event: Event; ownerToken: string }> {
  const db = getDb();
  const type = input.type as EventType;
  const pack = THEMES[type].avatarPack;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.transaction(async (tx) => {
        const [event] = await tx
          .insert(events)
          .values({
            slug: newEventSlug(input.name),
            name: input.name,
            type,
            location: input.location,
            startsAt: input.startsAt,
          })
          .returning();

        const defaults = DEFAULT_SUB_EVENTS[type];
        if (defaults.length > 0) {
          await tx.insert(subEvents).values(
            defaults.map((d, i) => ({ eventId: event.id, name: d.name, themeKey: d.themeKey, position: i })),
          );
        }

        const ownerToken = newInviteToken();
        await tx.insert(memberships).values({
          eventId: event.id,
          displayName: input.ownerName,
          role: "owner",
          rsvp: "yes",
          inviteToken: ownerToken,
          avatar: generateAvatar(pack, crypto.randomUUID()),
        });
        return { event, ownerToken };
      });
    } catch (err) {
      // Slug collision is astronomically rare but cheap to handle: try a new suffix.
      if (isUniqueViolation(err)) continue;
      throw err;
    }
  }
  throw new Error("Could not allocate a unique event link, please try again");
}

export async function getEventBySlug(slug: string): Promise<Event | null> {
  if (!isValidSlug(slug)) return null;
  const [event] = await getDb().select().from(events).where(eq(events.slug, slug)).limit(1);
  return event ?? null;
}

export async function listSubEvents(eventId: string): Promise<SubEvent[]> {
  return getDb()
    .select()
    .from(subEvents)
    .where(eq(subEvents.eventId, eventId))
    .orderBy(asc(subEvents.position), asc(subEvents.name));
}

export async function setJoinOpen(eventId: string, joinOpen: boolean): Promise<void> {
  await getDb().update(events).set({ joinOpen }).where(and(eq(events.id, eventId)));
}
