import { and, asc, count, eq, isNull, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { events, memberships, type AvatarSpec, type Event, type Membership } from "@/db/schema";
import { generateAvatar } from "@/lib/avatar";
import { MAX_MEMBERS_PER_EVENT } from "@/lib/defaults";
import { isValidToken, newInviteToken } from "@/lib/ids";
import type { AddGuestInput } from "@/lib/validation";
import { THEMES } from "@/themes";

/** What every member of an event may see about another member. No phone, no token. */
export type PublicMember = Pick<Membership, "id" | "displayName" | "role" | "side" | "rsvp"> & {
  avatar: AvatarSpec;
};

/** What hosts see: also the private contact number and the magic-link token. */
export type HostMember = PublicMember & Pick<Membership, "phone" | "inviteToken" | "revokedAt">;

export class EventFullError extends Error {
  constructor() {
    super("This event has reached its guest limit");
  }
}

async function assertRoom(eventId: string): Promise<void> {
  const [row] = await getDb()
    .select({ n: count() })
    .from(memberships)
    .where(and(eq(memberships.eventId, eventId), isNull(memberships.revokedAt)));
  if ((row?.n ?? 0) >= MAX_MEMBERS_PER_EVENT) throw new EventFullError();
}

/** Host adds a named guest. Returns the new member including their personal magic-link token. */
export async function addMember(event: Event, input: AddGuestInput): Promise<Membership> {
  await assertRoom(event.id);
  const pack = THEMES[event.type].avatarPack;
  const [member] = await getDb()
    .insert(memberships)
    .values({
      eventId: event.id,
      displayName: input.displayName,
      role: input.role,
      side: event.type === "shadi" ? input.side : null,
      phone: input.phone,
      inviteToken: newInviteToken(),
      avatar: generateAvatar(pack, crypto.randomUUID()),
    })
    .returning();
  return member;
}

/** Someone with the public event link joins by typing a name. Never gets a privileged role. */
export async function selfJoin(event: Event, displayName: string): Promise<Membership> {
  if (!event.joinOpen) throw new Error("This event is invite-only");
  await assertRoom(event.id);
  const pack = THEMES[event.type].avatarPack;
  const [member] = await getDb()
    .insert(memberships)
    .values({
      eventId: event.id,
      displayName,
      role: "guest",
      inviteToken: newInviteToken(),
      avatar: generateAvatar(pack, crypto.randomUUID()),
    })
    .returning();
  return member;
}

/** Look up a member by magic-link token. Revoked members and malformed tokens return null. */
export async function getMemberByToken(
  token: string,
): Promise<{ member: Membership; event: Event } | null> {
  if (!isValidToken(token)) return null;
  const [row] = await getDb()
    .select({ member: memberships, event: events })
    .from(memberships)
    .innerJoin(events, eq(events.id, memberships.eventId))
    .where(and(eq(memberships.inviteToken, token), isNull(memberships.revokedAt)))
    .limit(1);
  return row ?? null;
}

export async function listPublicMembers(eventId: string): Promise<PublicMember[]> {
  return getDb()
    .select({
      id: memberships.id,
      displayName: memberships.displayName,
      role: memberships.role,
      side: memberships.side,
      rsvp: memberships.rsvp,
      avatar: memberships.avatar,
    })
    .from(memberships)
    .where(and(eq(memberships.eventId, eventId), isNull(memberships.revokedAt)))
    .orderBy(asc(memberships.createdAt));
}

export async function listHostMembers(eventId: string): Promise<HostMember[]> {
  return getDb()
    .select({
      id: memberships.id,
      displayName: memberships.displayName,
      role: memberships.role,
      side: memberships.side,
      rsvp: memberships.rsvp,
      avatar: memberships.avatar,
      phone: memberships.phone,
      inviteToken: memberships.inviteToken,
      revokedAt: memberships.revokedAt,
    })
    .from(memberships)
    .where(eq(memberships.eventId, eventId))
    .orderBy(asc(memberships.createdAt));
}

export async function setRsvp(memberId: string, rsvp: "yes" | "no" | "maybe"): Promise<void> {
  await getDb().update(memberships).set({ rsvp }).where(eq(memberships.id, memberId));
}

/** Revoke a member's magic link. The owner can never be revoked. Scoped to the event so ids cannot cross events. */
export async function revokeMember(eventId: string, memberId: string): Promise<void> {
  await getDb()
    .update(memberships)
    .set({ revokedAt: new Date() })
    .where(
      and(eq(memberships.id, memberId), eq(memberships.eventId, eventId), ne(memberships.role, "owner")),
    );
}
