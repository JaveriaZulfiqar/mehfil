import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { EventNav } from "@/components/event-nav";
import { ThemedShell } from "@/components/themed-shell";
import { loadMemberPage } from "@/server/page-context";
import { listTracks } from "@/server/playlist";
import { addTrackAction, removeTrackAction, voteTrackAction } from "../../../plan-actions";

export default function PlaylistPage(props: PageProps<"/e/[slug]/playlist">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading playlist…</p>}>
      <Playlist {...props} />
    </Suspense>
  );
}

async function Playlist({ params }: PageProps<"/e/[slug]/playlist">) {
  const { slug } = await params;
  const { event, theme, viewer, isHost } = await loadMemberPage(slug);
  const tracks = await listTracks(event, viewer);

  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host={isHost} active="playlist" />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <div>
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold">Playlist</h1>
          <p className="text-muted">Everyone adds songs, everyone votes. The most-voted songs rise to the top.</p>
        </div>

        <section className="rounded-[var(--radius)] border border-border bg-surface p-4">
          <h2 className="font-semibold">Add a song</h2>
          <p className="text-sm text-muted">Paste a Spotify track link or a YouTube link.</p>
          <ActionForm action={addTrackAction.bind(null, slug)} submitLabel="Add song" resetOnSuccess className="mt-3">
            <input
              name="link"
              required
              maxLength={300}
              inputMode="url"
              placeholder="https://open.spotify.com/track/…"
              aria-label="Song link"
              className="w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
            />
          </ActionForm>
        </section>

        <section aria-labelledby="songs-h">
          <h2 id="songs-h" className="font-semibold">
            Songs · {tracks.length}
          </h2>
          {tracks.length === 0 ? <p className="mt-2 text-sm text-muted">No songs yet. Add the first one.</p> : null}
          <ol className="mt-2 space-y-2">
            {tracks.map((t) => (
              <li key={t.id} className="rounded-[var(--radius)] border border-border bg-surface p-3">
                <div className="flex items-center gap-3">
                  {t.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- small external artwork from an allow-listed host
                    <img src={t.thumbnailUrl} alt="" width={48} height={48} className="size-12 rounded-md object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <span aria-hidden="true" className="grid size-12 place-items-center rounded-md bg-border text-xl">
                      🎵
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p dir="auto" className="truncate font-medium">
                      {t.title}
                    </p>
                    <p className="text-xs text-muted">
                      {t.provider === "spotify" ? "Spotify" : "YouTube"}
                      {t.addedByName ? <> · added by <span dir="auto">{t.addedByName}</span></> : null}
                    </p>
                  </div>
                  <form action={voteTrackAction.bind(null, slug)}>
                    <input type="hidden" name="id" value={t.id} />
                    <button
                      type="submit"
                      aria-pressed={t.voted}
                      aria-label={`${t.voted ? "Remove your vote from" : "Vote for"} ${t.title}`}
                      className="rounded-full border border-border px-3 py-1.5 text-sm font-semibold aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                    >
                      👍 {t.votes}
                    </button>
                  </form>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-medium">Play here</summary>
                  {t.embedUrl ? (
                    <iframe
                      src={t.embedUrl}
                      title={t.title}
                      loading="lazy"
                      allow="autoplay; encrypted-media; clipboard-write; fullscreen"
                      referrerPolicy="strict-origin-when-cross-origin"
                      className={`mt-2 w-full rounded-lg border-0 ${t.provider === "spotify" ? "h-20" : "aspect-video"}`}
                    />
                  ) : null}
                  <a href={t.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs underline">
                    Open in {t.provider === "spotify" ? "Spotify" : "YouTube"}
                  </a>
                </details>
                {t.canRemove ? (
                  <form action={removeTrackAction.bind(null, slug)} className="mt-2">
                    <input type="hidden" name="id" value={t.id} />
                    <button type="submit" aria-label={`Remove ${t.title}`} className="rounded-full border border-border px-3 py-1 text-xs">
                      Remove
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </ThemedShell>
  );
}
