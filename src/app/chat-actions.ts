"use server";

import { z } from "zod";
import { deleteMessage, postMessage, toggleReaction } from "@/server/chat";
import { friendlyError } from "@/server/errors";
import { requireViewer } from "@/server/session";

export type ChatResult = { ok: true } | { ok: false; error: string };

const id = z.string().uuid();

export async function sendMessageAction(
  slug: string,
  channelId: string,
  body: string,
  replyToId: string | null = null,
): Promise<ChatResult> {
  if (!id.safeParse(channelId).success || typeof body !== "string") return { ok: false, error: "Invalid message" };
  if (replyToId !== null && !id.safeParse(replyToId).success) return { ok: false, error: "Invalid message" };
  try {
    const { event, viewer } = await requireViewer(slug);
    await postMessage(event, viewer, channelId, body, replyToId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function deleteMessageAction(slug: string, messageId: string): Promise<ChatResult> {
  if (!id.safeParse(messageId).success) return { ok: false, error: "Invalid request" };
  try {
    const { event, viewer } = await requireViewer(slug);
    await deleteMessage(event, viewer, messageId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function reactAction(slug: string, messageId: string, emoji: string): Promise<ChatResult> {
  if (!id.safeParse(messageId).success || typeof emoji !== "string") return { ok: false, error: "Invalid request" };
  try {
    const { event, viewer } = await requireViewer(slug);
    await toggleReaction(event, viewer, messageId, emoji);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}
