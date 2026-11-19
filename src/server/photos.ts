import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { memberships, photoLikes, photos, subEvents, type AvatarSpec, type Event, type Membership } from "@/db/schema";
import { ALLOWED_PHOTO_TYPES, MAX_PHOTO_BYTES, MAX_PHOTOS_PER_EVENT } from "@/lib/defaults";
import { ForbiddenError, isHost } from "./session";
import { enforce } from "./rate-limit";
import { getSupabaseAdmin, PHOTO_BUCKET } from "./supabase";

export const originalPath = (eventId: string, photoId: string) => `${eventId}/${photoId}/original`;
export const thumbPath = (eventId: string, photoId: string) => `${eventId}/${photoId}/thumb.jpg`;

export interface UploadTicket {
  photoId: string;
  original: { path: string; token: string };
  thumb: { path: string; token: string };
}

export interface PhotoView {
  id: string;
  thumbUrl: string;
  originalUrl: string;
  uploaderName: string;
  uploaderAvatar: AvatarSpec | null;
  subEventId: string | null;
  caption: string | null;
  likes: number;
  likedByMe: boolean;
  createdAt: string;
  canDelete: boolean;
  /** The uploader and hosts may edit the caption. */
  canCaption: boolean;
}

/** Reserve a photo row and hand the browser two one-time signed upload URLs (original + thumbnail). */
export async function startUpload(
  event: Event,
  viewer: Membership,
  input: { subEventId: string | null; bytes: number; contentType: string },
): Promise<UploadTicket> {
  if (!(ALLOWED_PHOTO_TYPES as readonly string[]).includes(input.contentType)) {
    throw new ForbiddenError("That file type is not supported. Use JPEG, PNG or WebP.");
  }
  if (!Number.isFinite(input.bytes) || input.bytes <= 0 || input.bytes > MAX_PHOTO_BYTES) {
    throw new ForbiddenError("Photos can be up to 20 MB each.");
  }
  await enforce(`upload:${viewer.id}`, 120, 600);

  const db = getDb();
  if (input.subEventId) {
    const [sub] = await db
      .select({ id: subEvents.id })
      .from(subEvents)
      .where(and(eq(subEvents.id, input.subEventId), eq(subEvents.eventId, event.id)))
      .limit(1);
    if (!sub) throw new ForbiddenError("Unknown album");
  }

  const [{ n }] = await db.select({ n: count() }).from(photos).where(eq(photos.eventId, event.id));
  if (n >= MAX_PHOTOS_PER_EVENT) throw new ForbiddenError("This event has reached its photo limit.");

  const [photo] = await db
    .insert(photos)
    .values({ eventId: event.id, subEventId: input.subEventId, uploaderId: viewer.id, bytes: input.bytes })
    .returning({ id: photos.id });

  const bucket = getSupabaseAdmin().storage.from(PHOTO_BUCKET);
  const [orig, thumb] = await Promise.all([
    bucket.createSignedUploadUrl(originalPath(event.id, photo.id)),
    bucket.createSignedUploadUrl(thumbPath(event.id, photo.id)),
  ]);
  if (orig.error || thumb.error || !orig.data || !thumb.data) {
    await db.delete(photos).where(eq(photos.id, photo.id));
    throw new Error("Could not prepare the upload");
  }
  return {
    photoId: photo.id,
    original: { path: orig.data.path, token: orig.data.token },
    thumb: { path: thumb.data.path, token: thumb.data.token },
  };
}

/** The browser says it finished uploading. Check the files really exist before showing the photo. */
export async function confirmUpload(
  event: Event,
  viewer: Membership,
  photoId: string,
  dims: { width: number; height: number },
): Promise<void> {
  const db = getDb();
  const [photo] = await db
    .select()
    .from(photos)
    .where(and(eq(photos.id, photoId), eq(photos.eventId, event.id)))
    .limit(1);
  if (!photo || photo.uploaderId !== viewer.id) throw new ForbiddenError("Unknown photo");
  if (photo.status !== "pending") return;

  const { data, error } = await getSupabaseAdmin().storage.from(PHOTO_BUCKET).list(`${event.id}/${photoId}`);
  const names = new Set((data ?? []).map((f) => f.name));
  if (error || !names.has("original") || !names.has("thumb.jpg")) {
    throw new ForbiddenError("Upload did not complete. Please try again.");
  }
  const clamp = (n: number) => Math.max(1, Math.min(20000, Math.round(n) || 1));
  await db
    .update(photos)
    .set({ status: "ready", width: clamp(dims.width), height: clamp(dims.height) })
    .where(eq(photos.id, photoId));
}

/** Ready photos, newest first, with short-lived signed URLs (the bucket is private). */
export async function listPhotos(
  event: Event,
  viewer: Membership,
  opts: { subEventId?: string | null; limit?: number } = {},
): Promise<PhotoView[]> {
  const db = getDb();
  const where = and(
    eq(photos.eventId, event.id),
    eq(photos.status, "ready"),
    opts.subEventId ? eq(photos.subEventId, opts.subEventId) : undefined,
  );
  const rows = await db
    .select({
      id: photos.id,
      subEventId: photos.subEventId,
      uploaderId: photos.uploaderId,
      createdAt: photos.createdAt,
      caption: photos.caption,
      likes: sql<number>`(select count(*)::int from photo_likes l where l.photo_id = ${photos.id})`,
      likedByMe: sql<boolean>`exists (select 1 from photo_likes l where l.photo_id = ${photos.id} and l.membership_id = ${viewer.id})`,
      uploaderName: memberships.displayName,
      uploaderAvatar: memberships.avatar,
    })
    .from(photos)
    .leftJoin(memberships, eq(memberships.id, photos.uploaderId))
    .where(where)
    .orderBy(desc(photos.createdAt))
    .limit(Math.min(opts.limit ?? 120, 300));
  if (rows.length === 0) return [];

  const paths = rows.flatMap((r) => [thumbPath(event.id, r.id), originalPath(event.id, r.id)]);
  const { data } = await getSupabaseAdmin().storage.from(PHOTO_BUCKET).createSignedUrls(paths, 60 * 60);
  const urlByPath = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  const host = isHost(viewer);

  return rows.flatMap((r) => {
    const thumbUrl = urlByPath.get(thumbPath(event.id, r.id));
    const originalUrl = urlByPath.get(originalPath(event.id, r.id));
    if (!thumbUrl || !originalUrl) return [];
    return [
      {
        id: r.id,
        thumbUrl,
        originalUrl,
        uploaderName: r.uploaderName ?? "Former guest",
        uploaderAvatar: r.uploaderAvatar,
        subEventId: r.subEventId,
        caption: r.caption,
        likes: r.likes,
        likedByMe: r.likedByMe,
        createdAt: r.createdAt.toISOString(),
        canDelete: host || r.uploaderId === viewer.id,
        canCaption: host || r.uploaderId === viewer.id,
      },
    ];
  });
}

/** Delete a photo and its files. Hosts can remove anything; guests only their own. */
export async function removePhoto(event: Event, viewer: Membership, photoId: string): Promise<void> {
  const db = getDb();
  const [photo] = await db
    .select()
    .from(photos)
    .where(and(eq(photos.id, photoId), eq(photos.eventId, event.id)))
    .limit(1);
  if (!photo) return;
  if (!isHost(viewer) && photo.uploaderId !== viewer.id) throw new ForbiddenError("Not your photo");
  await getSupabaseAdmin()
    .storage.from(PHOTO_BUCKET)
    .remove([originalPath(event.id, photoId), thumbPath(event.id, photoId)]);
  await db.delete(photos).where(inArray(photos.id, [photoId]));
}

/** Heart / un-heart a photo. One like per person. */
export async function toggleLike(event: Event, viewer: Membership, photoId: string): Promise<void> {
  await enforce(`like:${viewer.id}`, 200, 600);
  const db = getDb();
  const [photo] = await db
    .select({ id: photos.id })
    .from(photos)
    .where(and(eq(photos.id, photoId), eq(photos.eventId, event.id), eq(photos.status, "ready")))
    .limit(1);
  if (!photo) throw new ForbiddenError("Unknown photo");
  const removed = await db
    .delete(photoLikes)
    .where(and(eq(photoLikes.photoId, photoId), eq(photoLikes.membershipId, viewer.id)))
    .returning({ id: photoLikes.photoId });
  if (removed.length === 0) await db.insert(photoLikes).values({ photoId, membershipId: viewer.id }).onConflictDoNothing();
}

/** Add or clear a caption. The uploader and hosts only. */
export async function setCaption(event: Event, viewer: Membership, photoId: string, caption: string): Promise<void> {
  const db = getDb();
  const [photo] = await db
    .select()
    .from(photos)
    .where(and(eq(photos.id, photoId), eq(photos.eventId, event.id)))
    .limit(1);
  if (!photo) throw new ForbiddenError("Unknown photo");
  if (!isHost(viewer) && photo.uploaderId !== viewer.id) throw new ForbiddenError("Only the person who took it, or a host, can caption this");
  const clean = caption.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  await db.update(photos).set({ caption: clean || null }).where(eq(photos.id, photoId));
}
