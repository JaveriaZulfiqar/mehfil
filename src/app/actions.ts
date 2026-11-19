"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { addGuestSchema, createEventSchema, rsvpSchema, selfJoinSchema } from "@/lib/validation";
import { createEvent, getEventBySlug, setJoinOpen } from "@/server/events";
import { EventFullError, addMember, revokeMember, selfJoin, setRsvp } from "@/server/members";
import { RateLimitError, callerKey, enforce } from "@/server/rate-limit";
import {
  ForbiddenError,
  getViewer,
  requireHost,
  requireViewer,
  setSessionCookie,
} from "@/server/session";

export type FormState = { error?: string; ok?: boolean };

function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  const field = issue.path.length ? `${String(issue.path[0])}: ` : "";
  return `${field}${issue.message}`;
}

/** Turn expected failures into form messages; let unexpected ones surface as real errors. */
function toFormError(err: unknown): FormState {
  if (err instanceof ForbiddenError || err instanceof EventFullError || err instanceof RateLimitError) {
    return { error: err.message };
  }
  if (err instanceof Error && err.message === "This event is invite-only") return { error: err.message };
  throw err;
}

export async function createEventAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = createEventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  // Anyone can create an event, so cap it per network address: 10 an hour is plenty for a real host.
  let created;
  try {
    await enforce(`create:${await callerKey()}`, 10, 3600);
    created = await createEvent(parsed.data);
  } catch (err) {
    return toFormError(err);
  }
  const { event, ownerToken } = created;
  await setSessionCookie(event.slug, ownerToken);
  redirect(`/e/${event.slug}/host`);
}

export async function selfJoinAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = selfJoinSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const event = await getEventBySlug(slug);
  if (!event) return { error: "Unknown event" };
  // Already inside? Don't create a second identity.
  if (await getViewer(event)) redirect(`/e/${slug}`);

  try {
    // Open-join events let anyone add a name, so limit how fast one address can fill the guest list.
    await enforce(`join:${event.id}:${await callerKey()}`, 5, 3600);
    const member = await selfJoin(event, parsed.data.displayName);
    await setSessionCookie(slug, member.inviteToken);
  } catch (err) {
    return toFormError(err);
  }
  redirect(`/e/${slug}`);
}

export async function addGuestAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = addGuestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  try {
    const { event } = await requireHost(slug);
    await addMember(event, parsed.data);
  } catch (err) {
    return toFormError(err);
  }
  revalidatePath(`/e/${slug}/host`);
  return { ok: true };
}

export async function setRsvpAction(slug: string, formData: FormData): Promise<void> {
  const parsed = rsvpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { viewer } = await requireViewer(slug);
  await setRsvp(viewer.id, parsed.data.rsvp);
  revalidatePath(`/e/${slug}`);
}

export async function revokeMemberAction(slug: string, formData: FormData): Promise<void> {
  const memberId = z.string().uuid().safeParse(formData.get("memberId"));
  if (!memberId.success) return;
  const { event } = await requireHost(slug);
  await revokeMember(event.id, memberId.data);
  revalidatePath(`/e/${slug}/host`);
}

export async function toggleJoinOpenAction(slug: string): Promise<void> {
  const { event } = await requireHost(slug);
  await setJoinOpen(event.id, !event.joinOpen);
  revalidatePath(`/e/${slug}/host`);
}
