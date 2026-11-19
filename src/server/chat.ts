import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  channels,
  memberships,
  messageReactions,
  messages,
  subEvents,
  type Channel,
  type Event,
  type Membership,
} from "@/db/schema";
import { chatTopic, cleanMessage, isReaction, MAX_MESSAGE_LENGTH, type MessageView } from "@/lib/chat";
import { enforce } from "./rate-limit";
import { ForbiddenError, isHost } from "./session";

const newKey = () => randomBytes(18).toString("base64url");

/**
 * Make sure the event has its standard channels: General, Announcements (hosts post) and one per
 * sub-event. Safe to call on every visit: unique indexes plus ON CONFLICT DO NOTHING make it idempotent.
 */
export async function ensureChannels(event: Event): Promise<Channel[]> {
  const db = getDb();
  const subs = await db.select().from(subEvents).where(eq(subEvents.eventId, event.id)).orderBy(asc(subEvents.position));

  await db
    .insert(channels)
    .values([
      { eventId: event.id, name: "General", kind: "general", realtimeKey: newKey(), position: 0 },
      { eventId: event.id, name: "Announcements", kind: "announcement", realtimeKey: newKey(), position: 1 },
      ...subs.map((s, i) => ({
        eventId: event.id,
        subEventId: s.id,
        name: s.name,
        kind: "sub_event" as const,
        realtimeKey: newKey(),
        position: 10 + i,
      })),
    ])
    .onConflictDoNothing();

  return db.select().from(channels).where(eq(channels.eventId, event.id)).orderBy(asc(channels.position), asc(channels.name));
}

export function canPost(channel: Channel, viewer: Membership): boolean {
  return channel.kind !== "announcement" || isHost(viewer);
}

async function getChannel(event: Event, channelId: string): Promise<Channel> {
  const [channel] = await getDb()
    .select()
    .from(channels)
    .where(and(eq(channels.id, channelId), eq(channels.eventId, event.id)))
    .limit(1);
  if (!channel) throw new ForbiddenError("Unknown channel");
  return channel;
}

/** Tell everyone listening that something changed. No message content travels over the topic. */
async function ping(channel: Channel): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return;
  try {
    await fetch(`${url}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ topic: chatTopic(channel.realtimeKey), event: "changed", payload: {}, private: false }] }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Realtime is a nicety: clients also poll, so a failed ping must never fail the message itself.
  }
}

export async function listMessages(event: Event, viewer: Membership, channelId: string, limit = 100): Promise<MessageView[]> {
  const channel = await getChannel(event, channelId);
  const db = getDb();

  const rows = await db
    .select({
      id: messages.id,
      body: messages.body,
      createdAt: messages.createdAt,
      deletedAt: messages.deletedAt,
      senderId: messages.senderId,
      senderName: memberships.displayName,
      senderRole: memberships.role,
      senderAvatar: memberships.avatar,
    })
    .from(messages)
    .leftJoin(memberships, eq(memberships.id, messages.senderId))
    .where(eq(messages.channelId, channel.id))
    .orderBy(desc(messages.createdAt))
    .limit(Math.min(limit, 200));
  rows.reverse();
  if (rows.length === 0) return [];

  const reactionRows = await db
    .select({
      messageId: messageReactions.messageId,
      emoji: messageReactions.emoji,
      count: sql<number>`count(*)::int`,
      mine: sql<boolean>`bool_or(${messageReactions.membershipId} = ${viewer.id})`,
    })
    .from(messageReactions)
    .where(inArray(messageReactions.messageId, rows.map((r) => r.id)))
    .groupBy(messageReactions.messageId, messageReactions.emoji);

  const byMessage = new Map<string, { emoji: string; count: number; mine: boolean }[]>();
  for (const r of reactionRows) {
    const list = byMessage.get(r.messageId) ?? [];
    list.push({ emoji: r.emoji, count: r.count, mine: r.mine });
    byMessage.set(r.messageId, list);
  }

  const host = isHost(viewer);
  return rows.map((r) => ({
    id: r.id,
    // Deleted messages keep their place in the thread but never their text.
    body: r.deletedAt ? "" : r.body,
    createdAt: r.createdAt.toISOString(),
    deleted: Boolean(r.deletedAt),
    sender: r.senderId && r.senderName && r.senderRole && r.senderAvatar
      ? { id: r.senderId, name: r.senderName, role: r.senderRole, avatar: r.senderAvatar }
      : null,
    reactions: r.deletedAt ? [] : (byMessage.get(r.id) ?? []),
    canDelete: !r.deletedAt && (host || r.senderId === viewer.id),
  }));
}

export async function postMessage(event: Event, viewer: Membership, channelId: string, rawBody: string): Promise<void> {
  const body = cleanMessage(rawBody);
  if (!body) throw new ForbiddenError("Write a message first");
  if (body.length > MAX_MESSAGE_LENGTH) throw new ForbiddenError(`Messages can be up to ${MAX_MESSAGE_LENGTH} characters`);

  const channel = await getChannel(event, channelId);
  if (!canPost(channel, viewer)) throw new ForbiddenError("Only hosts can post in Announcements");
  await enforce(`chat:${viewer.id}`, 30, 60);

  await getDb().insert(messages).values({ channelId: channel.id, senderId: viewer.id, body });
  await ping(channel);
}

export async function deleteMessage(event: Event, viewer: Membership, messageId: string): Promise<void> {
  const db = getDb();
  const [row] = await db
    .select({ message: messages, channel: channels })
    .from(messages)
    .innerJoin(channels, eq(channels.id, messages.channelId))
    .where(and(eq(messages.id, messageId), eq(channels.eventId, event.id)))
    .limit(1);
  if (!row) return;
  if (!isHost(viewer) && row.message.senderId !== viewer.id) throw new ForbiddenError("Not your message");
  await db.update(messages).set({ deletedAt: new Date() }).where(and(eq(messages.id, messageId), isNull(messages.deletedAt)));
  await ping(row.channel);
}

export async function toggleReaction(event: Event, viewer: Membership, messageId: string, emoji: string): Promise<void> {
  if (!isReaction(emoji)) throw new ForbiddenError("Unsupported reaction");
  const db = getDb();
  const [row] = await db
    .select({ channel: channels })
    .from(messages)
    .innerJoin(channels, eq(channels.id, messages.channelId))
    .where(and(eq(messages.id, messageId), eq(channels.eventId, event.id), isNull(messages.deletedAt)))
    .limit(1);
  if (!row) throw new ForbiddenError("Unknown message");
  await enforce(`react:${viewer.id}`, 60, 60);

  const removed = await db
    .delete(messageReactions)
    .where(and(eq(messageReactions.messageId, messageId), eq(messageReactions.membershipId, viewer.id), eq(messageReactions.emoji, emoji)))
    .returning({ id: messageReactions.messageId });
  if (removed.length === 0) {
    await db.insert(messageReactions).values({ messageId, membershipId: viewer.id, emoji }).onConflictDoNothing();
  }
  await ping(row.channel);
}

export { getChannel };
