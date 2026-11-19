import { cookies, headers } from "next/headers";
import type { Event, Membership } from "@/db/schema";
import { isValidSlug, isValidToken } from "@/lib/ids";
import { getEventBySlug } from "./events";
import { ForbiddenError } from "./forbidden";
import { getMemberByToken } from "./members";

const NINETY_DAYS = 60 * 60 * 24 * 90;

/** One cookie per event, so a person can belong to several events at once. */
export function sessionCookieName(slug: string): string {
  return `mf_${slug}`;
}

/** Only call from a Server Action or Route Handler (cookies cannot be set while rendering). */
export async function setSessionCookie(slug: string, token: string): Promise<void> {
  const jar = await cookies();
  jar.set(sessionCookieName(slug), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: NINETY_DAYS,
  });
}

/** Forget this browser's identity for an event (used after leaving or deleting it). */
export async function clearSessionCookie(slug: string): Promise<void> {
  const jar = await cookies();
  jar.delete(sessionCookieName(slug));
}

/** The member this browser is acting as inside `event`, or null. Revoked links resolve to null. */
export async function getViewer(event: Event): Promise<Membership | null> {
  const jar = await cookies();
  const token = jar.get(sessionCookieName(event.slug))?.value;
  if (!token || !isValidToken(token)) return null;
  const found = await getMemberByToken(token);
  if (!found || found.member.eventId !== event.id) return null;
  return found.member;
}

export function isHost(member: Pick<Membership, "role"> | null | undefined): boolean {
  return member?.role === "owner" || member?.role === "cohost";
}

export { ForbiddenError };

/** Server Functions are reachable by direct POST, so every one re-checks who is calling. */
export async function requireViewer(slug: string): Promise<{ event: Event; viewer: Membership }> {
  if (!isValidSlug(slug)) throw new ForbiddenError("Unknown event");
  const event = await getEventBySlug(slug);
  if (!event) throw new ForbiddenError("Unknown event");
  const viewer = await getViewer(event);
  if (!viewer) throw new ForbiddenError("Join this event first");
  return { event, viewer };
}

export async function requireHost(slug: string): Promise<{ event: Event; viewer: Membership }> {
  const result = await requireViewer(slug);
  if (!isHost(result.viewer)) throw new ForbiddenError("Hosts only");
  return result;
}

/** Absolute site URL for invite links and QR codes. */
export async function getSiteUrl(): Promise<string> {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv && !fromEnv.includes("localhost")) return fromEnv.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) {
    const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return fromEnv?.replace(/\/$/, "") ?? "http://localhost:3000";
}
