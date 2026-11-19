"use client";

import { useEffect, useState } from "react";
import type { PhotoView } from "@/server/photos";
import { Icon } from "./icons";

const SLIDE_MS = 6000;
const REFRESH_MS = 15000;

/** Full-screen loop of the event's photos for a projector or TV. New uploads join the loop automatically. */
export function SlideshowWall({ slug, title }: { slug: string; title: string }) {
  const [photos, setPhotos] = useState<PhotoView[]>([]);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch(`/api/e/${slug}/photos?limit=80`, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { photos: PhotoView[] };
        if (alive) {
          setPhotos(data.photos);
          setFailed(false);
        }
      } catch {
        if (alive) setFailed(true);
      }
    }
    void load();
    const t = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [slug]);

  useEffect(() => {
    if (photos.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % photos.length), SLIDE_MS);
    return () => clearInterval(t);
  }, [photos.length]);

  const current = photos.length ? photos[index % photos.length] : null;

  return (
    <div className="fixed inset-0 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-5 py-3 text-sm opacity-80">
        <span className="font-[family-name:var(--font-heading)] text-lg font-semibold">{title}</span>
        <span>
          {photos.length ? `${(index % photos.length) + 1} / ${photos.length}` : ""}
          {failed ? " · reconnecting…" : ""}
        </span>
      </div>
      <div className="relative flex-1">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element -- private signed URL
          <img key={current.id} src={current.originalUrl} alt={`Photo by ${current.uploaderName}`} className="absolute inset-0 h-full w-full object-contain" />
        ) : (
          <p className="grid h-full place-items-center text-xl opacity-70">Waiting for the first photo…</p>
        )}
      </div>
      {current ? (
        <p className="flex items-center justify-center gap-2 px-5 py-3 text-center text-lg">
          <Icon name="camera" size={20} /> {current.uploaderName}
        </p>
      ) : null}
    </div>
  );
}
