"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { removePhotoAction } from "@/app/photo-actions";
import { Avatar } from "@/components/avatar";
import type { PhotoView } from "@/server/photos";

export function PhotoGrid({ slug, photos }: { slug: string; photos: PhotoView[] }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<PhotoView | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function show(p: PhotoView) {
    setError(null);
    setOpen(p);
    dialogRef.current?.showModal();
  }

  function remove(p: PhotoView) {
    if (!window.confirm("Delete this photo for everyone?")) return;
    startTransition(async () => {
      const res = await removePhotoAction(slug, p.id);
      if (!res.ok) return setError(res.error);
      dialogRef.current?.close();
      router.refresh();
    });
  }

  if (photos.length === 0) {
    return (
      <p className="rounded-[var(--radius)] border border-dashed border-border p-8 text-center text-muted">
        No photos yet. Be the first to add one!
      </p>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {photos.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => show(p)}
              className="block aspect-square w-full overflow-hidden rounded-lg bg-border"
              aria-label={`Open photo by ${p.uploaderName}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL, optimisation would not help */}
              <img src={p.thumbUrl} alt={`Photo by ${p.uploaderName}`} loading="lazy" className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(null)}
        className="m-auto max-h-[95vh] w-[min(95vw,900px)] rounded-[var(--radius)] bg-surface p-0 text-foreground backdrop:bg-black/70"
      >
        {open ? (
          <div className="flex max-h-[95vh] flex-col">
            {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL */}
            <img src={open.originalUrl} alt={`Photo by ${open.uploaderName}`} className="max-h-[75vh] w-full bg-black object-contain" />
            <div className="flex flex-wrap items-center gap-3 p-3">
              {open.uploaderAvatar ? <Avatar spec={open.uploaderAvatar} size="sm" /> : null}
              <span className="min-w-0 flex-1 truncate text-sm">
                {open.uploaderName} · {new Date(open.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}
              </span>
              <a href={open.originalUrl} target="_blank" rel="noreferrer" className="rounded-full border border-border px-3 py-1 text-sm">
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
              <button type="button" onClick={() => dialogRef.current?.close()} className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">
                Close
              </button>
            </div>
            {error ? <p role="alert" className="px-3 pb-3 text-sm text-red-700">{error}</p> : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
