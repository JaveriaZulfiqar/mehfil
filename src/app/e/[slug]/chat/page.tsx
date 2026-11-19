import Link from "next/link";
import { Suspense } from "react";
import { ChatRoom } from "@/components/chat-room";
import { EventNav } from "@/components/event-nav";
import { ThemedShell } from "@/components/themed-shell";
import { canPost, ensureChannels } from "@/server/chat";
import { loadMemberPage } from "@/server/page-context";

export default function ChatPage(props: PageProps<"/e/[slug]/chat">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading chat…</p>}>
      <Chat {...props} />
    </Suspense>
  );
}

async function Chat({ params, searchParams }: PageProps<"/e/[slug]/chat">) {
  const { slug } = await params;
  const { c } = await searchParams;
  const { event, theme, viewer, isHost } = await loadMemberPage(slug);

  const channels = await ensureChannels(event);
  const active = channels.find((ch) => ch.id === c) ?? channels[0];

  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host={isHost} active="chat" />
      <main className="mx-auto max-w-3xl space-y-3 px-4 py-4">
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Channels">
          {channels.map((ch) => (
            <li key={ch.id} className="shrink-0">
              <Link
                href={`/e/${slug}/chat?c=${ch.id}`}
                aria-current={ch.id === active.id ? "true" : undefined}
                className="block rounded-full border border-border px-3 py-1 text-sm font-medium aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground"
              >
                {ch.kind === "announcement" ? "📣 " : "# "}
                {ch.name}
              </Link>
            </li>
          ))}
        </ul>
        <ChatRoom
          key={active.id}
          slug={slug}
          channelId={active.id}
          realtimeKey={active.realtimeKey}
          canPost={canPost(active, viewer)}
        />
      </main>
    </ThemedShell>
  );
}
