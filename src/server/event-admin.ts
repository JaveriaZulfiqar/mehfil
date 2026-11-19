import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { events, photos, type Event } from "@/db/schema";
import type { UpdateEventInput } from "@/lib/validation";
import { originalPath, thumbPath } from "./photos";
import { getSupabaseAdmin, PHOTO_BUCKET } from "./supabase";

/** Change the basics of an event. The type (and so the theme) is fixed once created. */
export async function updateEvent(event: Event, input: UpdateEventInput): Promise<void> {
  await getDb()
    .update(events)
    .set({ name: input.name, location: input.location, startsAt: input.startsAt })
    .where(eq(events.id, event.id));
}

/**
 * Permanently delete an event: every photo file in storage first, then the event row, whose cascading
 * foreign keys remove guests, chat, ledger, playlist and the rest. The caller must have checked the owner role.
 */
export async function deleteEvent(event: Event): Promise<void> {
  const db = getDb();
  const rows = await db.select({ id: photos.id }).from(photos).where(eq(photos.eventId, event.id));
  const paths = rows.flatMap((r) => [originalPath(event.id, r.id), thumbPath(event.id, r.id)]);
  const bucket = getSupabaseAdmin().storage.from(PHOTO_BUCKET);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await bucket.remove(paths.slice(i, i + 100));
    if (error) throw new Error("Could not delete the event's photos, nothing was deleted");
  }
  await db.delete(events).where(eq(events.id, event.id));
}
