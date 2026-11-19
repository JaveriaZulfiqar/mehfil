"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { confirmUploadAction, startUploadAction } from "@/app/photo-actions";
import { fitWithin } from "@/lib/image-size";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

const BUCKET = "event-photos";
const MAX_BYTES = 20 * 1024 * 1024;
const THUMB_EDGE = 480;
const OK_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

type Item = { id: number; name: string; status: "uploading" | "done" | "error"; error?: string };

/** Decode, honour EXIF rotation, and draw a small JPEG for the gallery grid. */
async function makeThumb(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { width, height } = bitmap;
  const t = fitWithin(width, height, THUMB_EDGE);
  const canvas = document.createElement("canvas");
  canvas.width = t.width;
  canvas.height = t.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, t.width, t.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.8));
  if (!blob) throw new Error("thumbnail");
  return { blob, width, height };
}

/** Phone data in Pakistan drops often: retry a few times with growing pauses. */
async function withRetry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      await new Promise((r) => setTimeout(r, 800 * (i + 1) ** 2));
    }
  }
  throw last;
}

export function PhotoUploader({
  slug,
  albums,
}: {
  slug: string;
  albums: { id: string; name: string }[];
}) {
  const router = useRouter();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [album, setAlbum] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const nextId = useRef(1);

  const patch = (id: number, p: Partial<Item>) =>
    setItems((cur) => cur.map((i) => (i.id === id ? { ...i, ...p } : i)));

  async function uploadOne(file: File, id: number) {
    try {
      if (!OK_TYPES.includes(file.type)) throw new Error("Use a JPEG, PNG or WebP photo.");
      if (file.size > MAX_BYTES) throw new Error("Photos can be up to 20 MB each.");

      let thumb;
      try {
        thumb = await makeThumb(file);
      } catch {
        throw new Error("This photo format can't be read here. Try a JPEG or PNG.");
      }

      const started = await startUploadAction(slug, {
        subEventId: album || null,
        bytes: file.size,
        contentType: file.type,
      });
      if (!started.ok) throw new Error(started.error);
      const { ticket } = started;

      const storage = getSupabaseBrowser().storage.from(BUCKET);
      await withRetry(async () => {
        const [a, b] = await Promise.all([
          storage.uploadToSignedUrl(ticket.original.path, ticket.original.token, file, { contentType: file.type }),
          storage.uploadToSignedUrl(ticket.thumb.path, ticket.thumb.token, thumb.blob, { contentType: "image/jpeg" }),
        ]);
        // A retry after a half-finished attempt reports "already exists"; that file is fine.
        for (const r of [a, b]) {
          if (r.error && !/exist|duplicate/i.test(r.error.message)) throw r.error;
        }
      });

      const confirmed = await withRetry(() =>
        confirmUploadAction(slug, { photoId: ticket.photoId, width: thumb.width, height: thumb.height }),
      );
      if (!confirmed.ok) throw new Error(confirmed.error);
      patch(id, { status: "done" });
    } catch (err) {
      patch(id, { status: "error", error: err instanceof Error ? err.message : "Upload failed" });
    }
  }

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    const added = files.map((f) => ({ id: nextId.current++, name: f.name || "photo", status: "uploading" as const }));
    setItems((cur) => [...added, ...cur].slice(0, 30));

    // Two at a time: gentle on slow connections, still quick for a batch.
    const queue = files.map((f, i) => ({ f, id: added[i].id }));
    const worker = async () => {
      for (let job = queue.shift(); job; job = queue.shift()) await uploadOne(job.f, job.id);
    };
    await Promise.all([worker(), worker()]);
    router.refresh();
  }

  const busy = items.some((i) => i.status === "uploading");

  return (
    <section aria-labelledby="up-h" className="rounded-[var(--radius)] border border-border bg-surface p-4">
      <h2 id="up-h" className="font-semibold">
        Add photos
      </h2>
      <p className="text-sm text-muted">Full quality, straight from your phone. No WhatsApp compression.</p>

      {albums.length > 0 ? (
        <label className="mt-3 block text-sm font-medium">
          Album
          <select
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            className="mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2"
          >
            <option value="">All photos</option>
            {albums.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="rounded-[var(--radius)] bg-primary px-3 py-3 font-semibold text-primary-foreground"
        >
          📸 Take a photo
        </button>
        <button
          type="button"
          onClick={() => galleryRef.current?.click()}
          className="rounded-[var(--radius)] border-2 border-primary px-3 py-3 font-semibold text-primary"
        >
          🖼️ Choose photos
        </button>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        multiple
        hidden
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {items.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm" aria-live="polite">
          {items.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-2">
              <span className="truncate">{i.name}</span>
              <span className={i.status === "error" ? "text-red-700" : "text-muted"}>
                {i.status === "uploading" ? "Uploading…" : i.status === "done" ? "Done ✓" : i.error}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {busy ? <p className="mt-2 text-xs text-muted">Keep this page open until the uploads finish.</p> : null}
    </section>
  );
}
