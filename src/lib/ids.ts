import { randomBytes, randomInt } from "node:crypto";

// No 0/o/1/l/i so a code read aloud or typed from a poster is hard to get wrong.
const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** URL-safe, unguessable token for a personal magic link (192 bits). */
export function newInviteToken(): string {
  return randomBytes(24).toString("base64url");
}

/** Lowercase ASCII words joined by dashes; empty input falls back to "event". */
export function slugify(input: string): string {
  const base = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32)
    .replace(/-+$/g, "");
  return base || "event";
}

/** e.g. "ayesha-weds-bilal-k7m2q". The random suffix keeps slugs unique and hard to enumerate. */
export function newEventSlug(name: string): string {
  let suffix = "";
  for (let i = 0; i < 5; i++) suffix += SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)];
  return `${slugify(name)}-${suffix}`;
}

/** Event slugs look like "<words>-<5 chars>"; reject anything else before it reaches the database. */
export function isValidSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 48;
}

export function isValidToken(value: string): boolean {
  return /^[A-Za-z0-9_-]{32}$/.test(value);
}
