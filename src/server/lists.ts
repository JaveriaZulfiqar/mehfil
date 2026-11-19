import { and, asc, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { listItems, memberships, type Event, type Membership } from "@/db/schema";
import { ForbiddenError } from "./forbidden";
import { enforce } from "./rate-limit";
import { isHost } from "./session";

const MAX_ITEMS = 300;

type Kind = "packing" | "dish" | "todo";

/** Trips share a packing list, dawats a "who brings what" menu, weddings and seminars a host to-do list. */
export function listKindFor(type: Event["type"]): Kind {
  return type === "trip" ? "packing" : type === "dawat" ? "dish" : "todo";
}

/** Everyone edits the packing list and menu; to-dos are for the hosts. */
export function canEditList(event: Event, viewer: Membership): boolean {
  return listKindFor(event.type) === "todo" ? isHost(viewer) : true;
}

export interface ListItemView {
  id: string;
  title: string;
  done: boolean;
  assigneeId: string | null;
  assigneeName: string | null;
  mine: boolean;
  canDelete: boolean;
}

export async function getList(event: Event, viewer: Membership): Promise<ListItemView[]> {
  const rows = await getDb()
    .select({
      id: listItems.id,
      title: listItems.title,
      done: listItems.done,
      assigneeId: listItems.assigneeId,
      assigneeName: memberships.displayName,
      createdById: listItems.createdById,
    })
    .from(listItems)
    .leftJoin(memberships, eq(memberships.id, listItems.assigneeId))
    .where(and(eq(listItems.eventId, event.id), eq(listItems.kind, listKindFor(event.type))))
    .orderBy(asc(listItems.done), asc(listItems.createdAt));
  const host = isHost(viewer);
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    done: r.done,
    assigneeId: r.assigneeId,
    assigneeName: r.assigneeName,
    mine: r.assigneeId === viewer.id,
    canDelete: host || r.createdById === viewer.id,
  }));
}

export async function addListItem(event: Event, viewer: Membership, title: string): Promise<void> {
  if (!canEditList(event, viewer)) throw new ForbiddenError("Only hosts can add here");
  await enforce(`list:${viewer.id}`, 60, 600);
  const db = getDb();
  const [{ n }] = await db.select({ n: count() }).from(listItems).where(eq(listItems.eventId, event.id));
  if (n >= MAX_ITEMS) throw new ForbiddenError("This list is full");
  await db.insert(listItems).values({
    eventId: event.id,
    kind: listKindFor(event.type),
    title,
    createdById: viewer.id,
  });
}

async function getItem(event: Event, itemId: string) {
  const [item] = await getDb()
    .select()
    .from(listItems)
    .where(and(eq(listItems.id, itemId), eq(listItems.eventId, event.id)))
    .limit(1);
  return item ?? null;
}

/** "I'll take this": claim an item, or let go of one you hold. Hosts can release anyone's. */
export async function toggleClaim(event: Event, viewer: Membership, itemId: string): Promise<void> {
  const item = await getItem(event, itemId);
  if (!item) return;
  const db = getDb();
  if (item.assigneeId === null) {
    await db.update(listItems).set({ assigneeId: viewer.id }).where(eq(listItems.id, itemId));
  } else if (item.assigneeId === viewer.id || isHost(viewer)) {
    await db.update(listItems).set({ assigneeId: null }).where(eq(listItems.id, itemId));
  } else {
    throw new ForbiddenError("Someone else has already taken this");
  }
}

export async function toggleDone(event: Event, viewer: Membership, itemId: string): Promise<void> {
  if (!canEditList(event, viewer)) throw new ForbiddenError("Only hosts can tick items here");
  const item = await getItem(event, itemId);
  if (!item) return;
  await getDb().update(listItems).set({ done: !item.done }).where(eq(listItems.id, itemId));
}

export async function deleteListItem(event: Event, viewer: Membership, itemId: string): Promise<void> {
  const item = await getItem(event, itemId);
  if (!item) return;
  if (!isHost(viewer) && item.createdById !== viewer.id) throw new ForbiddenError("Only the person who added it, or a host, can remove this");
  await getDb().delete(listItems).where(eq(listItems.id, itemId));
}
