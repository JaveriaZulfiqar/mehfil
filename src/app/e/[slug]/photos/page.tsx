import Link from "next/link";
import { Suspense } from "react";
import { EventNav } from "@/components/event-nav";
import { PhotoGrid } from "@/components/photo-grid";
import { PhotoUploader } from "@/components/photo-uploader";
import { ThemedShell } from "@/components/themed-shell";
import { listSubEvents } from "@/server/events";
import { loadMemberPage } from "@/server/page-context";
import { listPhotos } from "@/server/photos";

export default function PhotosPage(props: PageProps<"/e/[slug]/photos">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading photos…</p>}>
      <Photos {...props} />
    </Suspense>
  );
}

async function Photos({ params, searchParams }: PageProps<"/e/[slug]/photos">) {
  const { slug } = await params;
  const { album } = await searchParams;
  const { event, theme, viewer, isHost } = await loadMemberPage(slug);

  const albums = await listSubEvents(event.id);
  const albumId = typeof album === "string" && albums.some((a) => a.id === album) ? album : null;
  const photos = await listPhotos(event, viewer, { subEventId: albumId });

  const chip = "rounded-full border px-3 py-1 text-sm font-medium";
  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host={isHost} active="photos" />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="font-[family-name:var(--font-heading)] text-2xl font-bold">Photos</h1>
            <p className="text-sm text-muted">{photos.length} shown · {event.name}</p>
          </div>
          <Link href={`/e/${slug}/slideshow`} className="rounded-full border border-border px-4 py-2 text-sm font-medium">
            ▶ Slideshow wall
          </Link>
        </div>

        <PhotoUploader slug={slug} albums={albums.map((a) => ({ id: a.id, name: a.name }))} />

        {albums.length > 0 ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by album">
            <Link
              href={`/e/${slug}/photos`}
              aria-current={albumId === null ? "true" : undefined}
              className={`${chip} border-border aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground`}
            >
              All
            </Link>
            {albums.map((a) => (
              <Link
                key={a.id}
                href={`/e/${slug}/photos?album=${a.id}`}
                aria-current={albumId === a.id ? "true" : undefined}
                className={`${chip} border-border aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground`}
              >
                {a.name}
              </Link>
            ))}
          </div>
        ) : null}

        <PhotoGrid slug={slug} photos={photos} />
      </main>
    </ThemedShell>
  );
}
