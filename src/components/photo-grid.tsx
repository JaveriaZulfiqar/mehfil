"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { captionPhotoAction, likePhotoAction, removePhotoAction } from "@/app/photo-actions";
import { Avatar } from "@/components/avatar";
import type { PhotoView } from "@/server/photos";
import { Icon } from "@/components/icons";

const ZIP_BATCH = 40;

/** Safe file name from the event name. */
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mehfil";

export function PhotoGrid({ slug, photos, eventName }: { slug: string; photos: PhotoView[]; eventName: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [zipState, setZipState] = useState<string | null>(null);

  // Always read the live row, so a like or caption shows up as soon as the page data refreshes.
  const open = photos.find((p) => p.id === openId) ?? null;

  function show(p: PhotoView) {
    setError(null);
    setCaption(p.caption ?? "");
    setOpenId(p.id);
    dialogRef.current?.showModal();
  }

  function act(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) return setError(res.error ?? "Something went wrong");
      setError(null);
      after?.();
      router.refresh();
    });
  }

  function remove(p: PhotoView) {
    if (!window.confirm("Delete this photo for everyone?")) return;
    act(() => removePhotoAction(slug, p.id), () => dialogRef.current?.close());
  }

  /** Zip originals in the browser, a batch at a time (JPEGs do not compress, so files are stored as-is). */
  async function downloadAll() {
    try {
      const { zipSync } = await import("fflate");
      for (let start = 0; start < photos.length; start += ZIP_BATCH) {
        const batch = photos.slice(start, start + ZIP_BATCH);
        const files: Record<string, Uint8Array> = {};
        for (let i = 0; i < batch.length; i++) {
          setZipState(`Packing ${start + i + 1} of ${photos.length}…`);
          const res = await fetch(batch[i].originalUrl);
          if (!res.ok) throw new Error("fetch");
          const type = res.headers.get("content-type") ?? "";
          const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : type.includes("hei") ? "heic" : "jpg";
          files[`${String(start + i + 1).padStart(3, "0")}-${slugify(batch[i].uploaderName)}.${ext}`] = new Uint8Array(await res.arrayBuffer());
        }
        const zip = zipSync(files, { level: 0 });
        const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: "application/zip" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `${slugify(eventName)}-photos-${Math.floor(start / ZIP_BATCH) + 1}.zip`;
        a.click();
        URL.revokeObjectURL(url);
      }
      setZipState(null);
    } catch {
      setZipState("Download failed. Check your connection and try again.");
    }
  }

  if (photos.length === 0) {
    return (
      <p className="rounded-[var(--radius)] border-2 border-dashed border-border p-8 text-center text-muted">
        No photos yet. Be the first to add one!
      </p>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">Tap a photo to see it full size, heart it or add a caption.</p>
        <button
          type="button"
          onClick={() => void downloadAll()}
          disabled={zipState !== null && !zipState.startsWith("Download failed")}
          className="rounded-full border-2 border-primary px-4 py-1.5 text-sm font-semibold text-primary disabled:opacity-60"
        >
          <span className="inline-flex items-center gap-1.5">
            <Icon name="download" size={16} /> Download all ({photos.length})
          </span>
        </button>
      </div>
      {zipState ? (
        <p role="status" className="text-sm text-muted">
          {zipState}
        </p>
      ) : null}

      <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {photos.map((p) => (
          <li key={p.id} className="relative">
            <button
              type="button"
              onClick={() => show(p)}
              className="block aspect-square w-full overflow-hidden rounded-lg border-2 border-white bg-border shadow-sm"
              aria-label={`Open photo by ${p.uploaderName}${p.caption ? `: ${p.caption}` : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL, optimisation would not help */}
              <img src={p.thumbUrl} alt={p.caption ?? `Photo by ${p.uploaderName}`} loading="lazy" className="h-full w-full object-cover" />
            </button>
            {p.likes > 0 ? (
              <span className="pointer-events-none absolute bottom-1 left-1 rounded-full bg-white/90 px-1.5 py-0.5 text-xs font-semibold text-foreground shadow">
                <span className="inline-flex items-center gap-1">
                  <Icon name="heart" size={12} filled className="text-red-600" /> {p.likes}
                </span>
              </span>
            ) : null}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setOpenId(null)}
        className="m-auto max-h-[95vh] w-[min(95vw,900px)] rounded-[var(--radius)] bg-surface p-0 text-foreground backdrop:bg-black/70"
      >
        {open ? (
          <div className="flex max-h-[95vh] flex-col overflow-y-auto">
            {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL */}
            <img src={open.originalUrl} alt={open.caption ?? `Photo by ${open.uploaderName}`} className="max-h-[65vh] w-full bg-black object-contain" />
            <div className="space-y-3 p-3">
              <div className="flex flex-wrap items-center gap-3">
                {open.uploaderAvatar ? <Avatar spec={open.uploaderAvatar} size="sm" /> : null}
                <span className="min-w-0 flex-1 truncate text-sm">
                  {open.uploaderName} · {new Date(open.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}
                </span>
                <button
                  type="button"
                  onClick={() => act(() => likePhotoAction(slug, open.id))}
                  disabled={pending}
                  aria-pressed={open.likedByMe}
                  className="rounded-full border-2 border-border px-3 py-1 text-sm font-semibold aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  <span className="inline-flex items-center gap-1">
                    <Icon name="heart" size={16} filled={open.likedByMe} className={open.likedByMe ? "" : "text-red-600"} /> {open.likes}
                  </span>
                </button>
              </div>

              {open.canCaption ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    act(() => captionPhotoAction(slug, open.id, caption));
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    maxLength={200}
                    dir="auto"
                    placeholder="Add a caption"
                    aria-label="Caption"
                    className="min-w-0 flex-1 rounded-[var(--radius)] border border-border bg-background px-3 py-1.5 text-sm"
                  />
                  <button type="submit" disabled={pending} className="rounded-full border border-border px-3 py-1 text-sm">
                    Save
                  </button>
                </form>
              ) : open.caption ? (
                <p dir="auto" className="text-sm">
                  {open.caption}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <a href={open.originalUrl} target="_blank" rel="noreferrer" download className="rounded-full border border-border px-3 py-1 text-sm">
                  Open original
                </a>
                {open.canDelete ? (
                  <button
                    type="button"
                    onClick={() => remove(open)}
                    disabled={pending}
                    className="rounded-full border border-red-300 px-3 py-1 text-sm text-red-700 disabled:opacity-60"
                  >
                    Delete
                  </button>
                ) : null}
                <button type="button" onClick={() => dialogRef.current?.close()} className="ml-auto rounded-full bg-primary px-4 py-1 text-sm font-semibold text-primary-foreground">
                  Close
                </button>
              </div>
              {error ? (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
