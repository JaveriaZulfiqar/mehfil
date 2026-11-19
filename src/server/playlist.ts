import { and, asc, count, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { memberships, playlistTracks, trackVotes, type Event, type Membership } from "@/db/schema";
import { oembedEndpoint, parseMusicLink, safeThumbnail, type ParsedMusicLink } from "@/lib/music-links";
import { enforce } from "./rate-limit";
import { ForbiddenError, isHost } from "./session";

const MAX_TRACKS = 200;

export interface TrackView {
  id: string;
  provider: string;
  externalId: string;
  url: string;
  embedUrl: string;
  title: string;
  thumbnailUrl: string | null;
  addedByName: string | null;
  votes: number;
  voted: boolean;
  canRemove: boolean;
}

/** Title and artwork from the provider's public oEmbed endpoint. Failure is fine: we fall back to a plain title. */
async function fetchMeta(link: ParsedMusicLink): Promise<{ title: string; thumbnailUrl: string | null }> {
  const fallback = { title: link.provider === "spotify" ? "Spotify track" : "YouTube video", thumbnailUrl: null };
  try {
    // The host is fixed by oembedEndpoint() from a strictly parsed id, so user input cannot redirect this request.
    const res = await fetch(oembedEndpoint(link), { signal: AbortSignal.timeout(4000), headers: { Accept: "application/json" } });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { title?: unknown; thumbnail_url?: unknown };
    const title = typeof data.title === "string" ? data.title.replace(/\s+/g, " ").trim().slice(0, 150) : "";
    return { title: title || fallback.title, thumbnailUrl: safeThumbnail(data.thumbnail_url) };
  } catch {
    return fallback;
  }
}

export async function addTrack(event: Event, viewer: Membership, rawLink: string): Promise<void> {
  const link = parseMusicLink(rawLink);
  if (!link) throw new ForbiddenError("Paste a Spotify track link or a YouTube link");
  await enforce(`track:${viewer.id}`, 20, 600);

  const db = getDb();
  const [{ n }] = await db.select({ n: count() }).from(playlistTracks).where(eq(playlistTracks.eventId, event.id));
  if (n >= MAX_TRACKS) throw new ForbiddenError("The playlist is full");

  const meta = await fetchMeta(link);
  const [track] = await db
    .insert(playlistTracks)
    .values({
      eventId: event.id,
      provider: link.provider,
      externalId: link.externalId,
      url: link.canonicalUrl,
      title: meta.title,
      thumbnailUrl: meta.thumbnailUrl,
      addedById: viewer.id,
    })
    .onConflictDoNothing()
    .returning({ id: playlistTracks.id });
  if (!track) throw new ForbiddenError("That song is already in the playlist");

  // Adding a song counts as your own vote for it.
  await db.insert(trackVotes).values({ trackId: track.id, membershipId: viewer.id }).onConflictDoNothing();
}

export async function listTracks(event: Event, viewer: Membership): Promise<TrackView[]> {
  const rows = await getDb()
    .select({
      id: playlistTracks.id,
      provider: playlistTracks.provider,
      externalId: playlistTracks.externalId,
      url: playlistTracks.url,
      title: playlistTracks.title,
      thumbnailUrl: playlistTracks.thumbnailUrl,
      addedById: playlistTracks.addedById,
      addedByName: memberships.displayName,
      createdAt: playlistTracks.createdAt,
      votes: sql<number>`(select count(*)::int from track_votes v where v.track_id = ${playlistTracks.id})`,
      voted: sql<boolean>`exists (select 1 from track_votes v where v.track_id = ${playlistTracks.id} and v.membership_id = ${viewer.id})`,
    })
    .from(playlistTracks)
    .leftJoin(memberships, eq(memberships.id, playlistTracks.addedById))
    .where(eq(playlistTracks.eventId, event.id))
    .orderBy(asc(playlistTracks.createdAt));

  const host = isHost(viewer);
  return rows
    .map((r) => {
      const parsed = parseMusicLink(r.url);
      return {
        id: r.id,
        provider: r.provider,
        externalId: r.externalId,
        url: r.url,
        // Rebuilt from the stored link so an embed URL is never taken from the database as-is.
        embedUrl: parsed?.embedUrl ?? "",
        title: r.title,
        thumbnailUrl: safeThumbnail(r.thumbnailUrl),
        addedByName: r.addedByName,
        votes: r.votes,
        voted: r.voted,
        canRemove: host || r.addedById === viewer.id,
      };
    })
    .sort((a, b) => b.votes - a.votes);
}

export async function toggleVote(event: Event, viewer: Membership, trackId: string): Promise<void> {
  await enforce(`vote:${viewer.id}`, 120, 600);
  const db = getDb();
  const [track] = await db
    .select({ id: playlistTracks.id })
    .from(playlistTracks)
    .where(and(eq(playlistTracks.id, trackId), eq(playlistTracks.eventId, event.id)))
    .limit(1);
  if (!track) throw new ForbiddenError("Unknown song");

  const removed = await db
    .delete(trackVotes)
    .where(and(eq(trackVotes.trackId, trackId), eq(trackVotes.membershipId, viewer.id)))
    .returning({ id: trackVotes.trackId });
  if (removed.length === 0) await db.insert(trackVotes).values({ trackId, membershipId: viewer.id }).onConflictDoNothing();
}

export async function removeTrack(event: Event, viewer: Membership, trackId: string): Promise<void> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(playlistTracks)
    .where(and(eq(playlistTracks.id, trackId), eq(playlistTracks.eventId, event.id)))
    .limit(1);
  if (!row) return;
  if (!isHost(viewer) && row.addedById !== viewer.id) throw new ForbiddenError("Only the person who added it, or a host, can remove this");
  await db.delete(playlistTracks).where(eq(playlistTracks.id, trackId));
}
