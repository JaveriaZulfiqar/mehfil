import Link from "next/link";
import { Suspense } from "react";
import { EventFrame } from "@/components/event-frame";
import { PhotoGrid } from "@/components/photo-grid";
import { PhotoUploader } from "@/components/photo-uploader";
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
  const ctx = await loadMemberPage(slug);
  const { event, viewer } = ctx;

  const albums = await listSubEvents(event.id);
  const albumId = typeof album === "string" && albums.some((a) => a.id === album) ? album : null;
  const photos = await listPhotos(event, viewer, { subEventId: albumId });

  const chip = "rounded-full border px-3 py-1 text-sm font-medium";
  return (
    <EventFrame ctx={ctx} active="photos" title="Photos" urdu="تصاویر" subtitle={`${photos.length} shown · ${event.name}`}>
        <div className="flex justify-end">
          <Link href={`/e/${slug}/slideshow`} className="rounded-full border-2 border-primary px-4 py-2 text-sm font-semibold text-primary">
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

        <PhotoGrid slug={slug} photos={photos} eventName={event.name} />
    </EventFrame>
  );
}
