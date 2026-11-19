"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { deleteMessageAction, reactAction, sendMessageAction } from "@/app/chat-actions";
import { Avatar, RoleBadge } from "@/components/avatar";
import { chatTopic, MAX_MESSAGE_LENGTH, REACTIONS, type MessageView } from "@/lib/chat";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import { Icon } from "./icons";

const POLL_MS = 10_000;

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" });

export function ChatRoom({
  slug,
  channelId,
  realtimeKey,
  canPost,
}: {
  slug: string;
  channelId: string;
  realtimeKey: string;
  canPost: boolean;
}) {
  const [messages, setMessages] = useState<MessageView[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<MessageView | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/e/${slug}/chat/${channelId}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { messages: MessageView[] };
      setMessages(data.messages);
      setLoaded(true);
    } catch {
      // Keep what we have; the next poll or realtime ping retries.
    }
  }, [slug, channelId]);

  // Initial load, a slow poll as a safety net, and a realtime "something changed" ping for instant updates.
  useEffect(() => {
    const first = setTimeout(load, 0);
    const poll = setInterval(load, POLL_MS);
    const sb = getSupabaseBrowser();
    const topic = sb
      .channel(chatTopic(realtimeKey))
      .on("broadcast", { event: "changed" }, () => void load())
      .subscribe();
    return () => {
      clearTimeout(first);
      clearInterval(poll);
      void sb.removeChannel(topic);
    };
  }, [load, realtimeKey]);

  useEffect(() => {
    const el = listRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    const res = await sendMessageAction(slug, channelId, body, replyTo?.id ?? null);
    setSending(false);
    if (!res.ok) return setError(res.error);
    setDraft("");
    setReplyTo(null);
    stickToBottom.current = true;
    await load();
  }

  async function act(fn: () => Promise<{ ok: boolean; error?: string }>) {
    const res = await fn();
    if (!res.ok) setError(res.error ?? "Something went wrong");
    await load();
  }

  return (
    <div className="flex h-[calc(100dvh-9rem)] min-h-[24rem] flex-col rounded-[var(--radius)] border border-border bg-surface">
      <div
        ref={listRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex-1 space-y-3 overflow-y-auto p-3"
        aria-live="polite"
        aria-label="Messages"
      >
        {!loaded ? <p className="text-center text-sm text-muted">Loading messages…</p> : null}
        {loaded && messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">No messages yet. Say salam!</p>
        ) : null}

        {messages.map((m) => (
          <article key={m.id} className="flex gap-2">
            {m.sender ? <Avatar spec={m.sender.avatar} size="sm" /> : <span className="h-8 w-8 shrink-0" />}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">{m.sender?.name ?? "Former guest"}</span>
                {m.sender ? <RoleBadge role={m.sender.role} /> : null}
                <span className="text-xs text-muted">{time(m.createdAt)}</span>
              </p>
              {m.replyTo ? (
                <p dir="auto" className="mb-1 truncate rounded-md border-l-4 border-[var(--c2)] bg-black/5 px-2 py-0.5 text-xs text-muted">
                  <strong>{m.replyTo.senderName}</strong>: {m.replyTo.snippet}
                </p>
              ) : null}
              {m.deleted ? (
                <p className="text-sm italic text-muted">This message was deleted</p>
              ) : (
                <p dir="auto" className="whitespace-pre-wrap break-words text-[15px]">
                  {m.body}
                </p>
              )}
              {!m.deleted ? (
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {REACTIONS.map((emoji) => {
                    const r = m.reactions.find((x) => x.emoji === emoji);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        aria-pressed={r?.mine ?? false}
                        aria-label={`React ${emoji}`}
                        onClick={() => act(() => reactAction(slug, m.id, emoji))}
                        className={`rounded-full border px-2 py-0.5 text-xs ${
                          r ? "border-primary bg-background" : "border-transparent opacity-50 hover:opacity-100"
                        } aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground`}
                      >
                        {emoji}
                        {r ? ` ${r.count}` : ""}
                      </button>
                    );
                  })}
                  {canPost ? (
                    <button type="button" onClick={() => setReplyTo(m)} className="ml-1 rounded-full px-2 py-0.5 text-xs text-muted hover:text-foreground">
                      ↩ Reply
                    </button>
                  ) : null}
                  {m.canDelete ? (
                    <button
                      type="button"
                      onClick={() => window.confirm("Delete this message?") && act(() => deleteMessageAction(slug, m.id))}
                      className="ml-auto text-xs text-muted underline"
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>

      {error ? (
        <p role="alert" className="border-t border-border px-3 py-1 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {replyTo ? (
        <div className="flex items-center gap-2 border-t border-border bg-black/5 px-3 py-1 text-xs">
          <span dir="auto" className="min-w-0 flex-1 truncate">
            Replying to <strong>{replyTo.sender?.name ?? "Former guest"}</strong>: {replyTo.body.slice(0, 80)}
          </span>
          <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply" className="font-bold">
            <Icon name="close" size={14} />
          </button>
        </div>
      ) : null}

      {canPost ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex items-end gap-2 border-t border-border p-2"
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={1}
            dir="auto"
            placeholder="Write a message…"
            aria-label="Message"
            className="max-h-32 min-h-10 flex-1 resize-none rounded-[var(--radius)] border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="submit"
            disabled={sending || draft.trim() === ""}
            className="rounded-[var(--radius)] bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50"
          >
            Send
          </button>
        </form>
      ) : (
        <p className="border-t border-border p-3 text-center text-sm text-muted">Only hosts can post here.</p>
      )}
    </div>
  );
}
