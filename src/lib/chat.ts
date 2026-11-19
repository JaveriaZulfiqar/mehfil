import type { AvatarSpec } from "@/db/schema";

export const MAX_MESSAGE_LENGTH = 1000;

/** The small, fixed set of reactions. Keeps the UI simple and stops arbitrary text being stored as an "emoji". */
export const REACTIONS = ["👍", "❤️", "😂", "🙏", "🎉"] as const;
export type Reaction = (typeof REACTIONS)[number];

export function isReaction(value: string): value is Reaction {
  return (REACTIONS as readonly string[]).includes(value);
}

/** Collapse whitespace runs, drop control characters, keep line breaks (max two in a row). */
export function cleanMessage(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface ReactionCount {
  emoji: string;
  count: number;
  mine: boolean;
}

export interface MessageView {
  id: string;
  body: string;
  createdAt: string;
  deleted: boolean;
  sender: { id: string; name: string; role: string; avatar: AvatarSpec } | null;
  /** The message this one answers, shown as a quote above it. */
  replyTo: { id: string; senderName: string; snippet: string } | null;
  reactions: ReactionCount[];
  canDelete: boolean;
}

/** Realtime topic for a channel. The key is secret, so only members of the event can derive the topic. */
export function chatTopic(realtimeKey: string): string {
  return `chat:${realtimeKey}`;
}
