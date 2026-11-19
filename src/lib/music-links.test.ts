import { describe, expect, it } from "vitest";
import { oembedEndpoint, parseMusicLink, safeThumbnail } from "./music-links";

describe("parseMusicLink", () => {
  it("parses Spotify track links, with tracking params and intl prefix", () => {
    const id = "4uLU6hMCjMI75M1A2tKUQC";
    for (const u of [
      `https://open.spotify.com/track/${id}`,
      `https://open.spotify.com/track/${id}?si=abc123`,
      `https://open.spotify.com/intl-pk/track/${id}`,
    ]) {
      expect(parseMusicLink(u)).toMatchObject({ provider: "spotify", externalId: id, embedUrl: `https://open.spotify.com/embed/track/${id}` });
    }
  });

  it("parses YouTube links in all common shapes", () => {
    const id = "dQw4w9WgXcQ";
    for (const u of [
      `https://www.youtube.com/watch?v=${id}`,
      `https://youtu.be/${id}?t=10`,
      `https://music.youtube.com/watch?v=${id}&list=x`,
      `https://www.youtube.com/shorts/${id}`,
      `  https://m.youtube.com/watch?v=${id}  `,
    ]) {
      expect(parseMusicLink(u)).toMatchObject({ provider: "youtube", externalId: id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}` });
    }
  });

  it("rejects everything else", () => {
    for (const u of [
      "not a url",
      "javascript:alert(1)",
      "ftp://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
      "https://evil.example/track/4uLU6hMCjMI75M1A2tKUQC",
      "https://open.spotify.com.evil.example/track/4uLU6hMCjMI75M1A2tKUQC",
      "https://open.spotify.com/album/4uLU6hMCjMI75M1A2tKUQC",
      "https://open.spotify.com/track/short",
      "https://www.youtube.com/watch?v=short",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ%22onload%3D",
      "https://youtu.be/",
    ]) {
      expect(parseMusicLink(u)).toBeNull();
    }
  });

  it("only ever builds oEmbed requests to the providers' own hosts", () => {
    const sp = parseMusicLink("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC")!;
    const yt = parseMusicLink("https://youtu.be/dQw4w9WgXcQ")!;
    expect(new URL(oembedEndpoint(sp)).hostname).toBe("open.spotify.com");
    expect(new URL(oembedEndpoint(yt)).hostname).toBe("www.youtube.com");
  });
});

describe("safeThumbnail", () => {
  it("allows provider image hosts only", () => {
    expect(safeThumbnail("https://i.scdn.co/image/abc")).toBe("https://i.scdn.co/image/abc");
    expect(safeThumbnail("https://i.ytimg.com/vi/x/hqdefault.jpg")).not.toBeNull();
    expect(safeThumbnail("https://evil.example/x.png")).toBeNull();
    expect(safeThumbnail("http://i.scdn.co/image/abc")).toBeNull();
    expect(safeThumbnail("javascript:alert(1)")).toBeNull();
    expect(safeThumbnail(42)).toBeNull();
  });
});
