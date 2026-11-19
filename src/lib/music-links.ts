export type MusicProvider = "spotify" | "youtube";

export interface ParsedMusicLink {
  provider: MusicProvider;
  externalId: string;
  /** Normalised link we store and send to the provider's oEmbed endpoint. */
  canonicalUrl: string;
  /** URL for the provider's embed player. Built by us from the id, never taken from user input. */
  embedUrl: string;
}

const SPOTIFY_HOSTS = new Set(["open.spotify.com"]);
const YOUTUBE_HOSTS = new Set(["www.youtube.com", "youtube.com", "m.youtube.com", "music.youtube.com"]);

/**
 * Accepts Spotify track links and YouTube video links, and nothing else. Anything that is not exactly one
 * of these shapes returns null, so arbitrary URLs never reach the database or an outgoing request.
 */
export function parseMusicLink(input: string): ParsedMusicLink | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();

  if (SPOTIFY_HOSTS.has(host)) {
    // /track/<22 base62>, optionally prefixed by /intl-xx/
    const m = url.pathname.match(/^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?track\/([A-Za-z0-9]{22})\/?$/);
    if (!m) return null;
    return {
      provider: "spotify",
      externalId: m[1],
      canonicalUrl: `https://open.spotify.com/track/${m[1]}`,
      embedUrl: `https://open.spotify.com/embed/track/${m[1]}`,
    };
  }

  let id: string | null = null;
  if (host === "youtu.be") {
    id = url.pathname.slice(1).split("/")[0] || null;
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})\/?$/);
      id = m ? m[1] : null;
    }
  }
  if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
    return {
      provider: "youtube",
      externalId: id,
      canonicalUrl: `https://www.youtube.com/watch?v=${id}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    };
  }
  return null;
}

/** Only show thumbnails from the providers' own image hosts. */
const THUMB_HOSTS = new Set(["i.scdn.co", "img.youtube.com", "i.ytimg.com"]);

export function safeThumbnail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && THUMB_HOSTS.has(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}

export function oembedEndpoint(link: ParsedMusicLink): string {
  return link.provider === "spotify"
    ? `https://open.spotify.com/oembed?url=${encodeURIComponent(link.canonicalUrl)}`
    : `https://www.youtube.com/oembed?url=${encodeURIComponent(link.canonicalUrl)}&format=json`;
}
