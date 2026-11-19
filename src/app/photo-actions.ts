"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyError } from "@/server/errors";
import { confirmUpload, removePhoto, setCaption, startUpload, toggleLike, type UploadTicket } from "@/server/photos";
import { requireViewer } from "@/server/session";

const startSchema = z.object({
  subEventId: z.string().uuid().nullable(),
  bytes: z.number().int().positive(),
  contentType: z.string().max(40),
});
const confirmSchema = z.object({
  photoId: z.string().uuid(),
  width: z.number().positive(),
  height: z.number().positive(),
});

export type StartUploadResult = { ok: true; ticket: UploadTicket } | { ok: false; error: string };
export type SimpleResult = { ok: true } | { ok: false; error: string };

/** Server Functions are public endpoints: validate input and re-check membership every time. */
export async function startUploadAction(slug: string, input: unknown): Promise<StartUploadResult> {
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid upload request" };
  try {
    const { event, viewer } = await requireViewer(slug);
    return { ok: true, ticket: await startUpload(event, viewer, parsed.data) };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function confirmUploadAction(slug: string, input: unknown): Promise<SimpleResult> {
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request" };
  try {
    const { event, viewer } = await requireViewer(slug);
    await confirmUpload(event, viewer, parsed.data.photoId, parsed.data);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function removePhotoAction(slug: string, photoId: string): Promise<SimpleResult> {
  if (!z.string().uuid().safeParse(photoId).success) return { ok: false, error: "Invalid request" };
  try {
    const { event, viewer } = await requireViewer(slug);
    await removePhoto(event, viewer, photoId);
    revalidatePath(`/e/${slug}/photos`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function likePhotoAction(slug: string, photoId: string): Promise<SimpleResult> {
  if (!z.string().uuid().safeParse(photoId).success) return { ok: false, error: "Invalid request" };
  try {
    const { event, viewer } = await requireViewer(slug);
    await toggleLike(event, viewer, photoId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function captionPhotoAction(slug: string, photoId: string, caption: string): Promise<SimpleResult> {
  if (!z.string().uuid().safeParse(photoId).success || typeof caption !== "string") return { ok: false, error: "Invalid request" };
  try {
    const { event, viewer } = await requireViewer(slug);
    await setCaption(event, viewer, photoId, caption);
    revalidatePath(`/e/${slug}/photos`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}
