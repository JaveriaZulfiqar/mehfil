"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { listItemSchema, questionSchema, updateEventSchema, updateMemberSchema } from "@/lib/validation";
import { friendlyError } from "@/server/errors";
import { deleteEvent, updateEvent } from "@/server/event-admin";
import { ForbiddenError } from "@/server/forbidden";
import { addListItem, deleteListItem, toggleClaim, toggleDone } from "@/server/lists";
import { leaveEvent, restoreMember, rotateInviteToken, setMyAvatar, updateMember } from "@/server/members";
import { askQuestion, deleteQuestion, toggleAnswered, toggleQuestionVote } from "@/server/questions";
import { clearSessionCookie, requireHost, requireViewer } from "@/server/session";
import type { FormState } from "./actions";

const id = z.string().uuid();

function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  const field = issue.path.length ? `${String(issue.path[0])}: ` : "";
  return `${field}${issue.message}`;
}

async function run(paths: string[], slug: string, work: () => Promise<void>): Promise<FormState> {
  try {
    await work();
  } catch (err) {
    return { error: friendlyError(err) };
  }
  for (const p of paths) revalidatePath(`/e/${slug}${p}`);
  return { ok: true };
}

async function runQuiet(slug: string, path: string, work: () => Promise<void>): Promise<void> {
  try {
    await work();
  } catch (err) {
    friendlyError(err);
  }
  revalidatePath(`/e/${slug}${path}`);
}

/* ---------- Event settings ---------- */

export async function updateEventAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = updateEventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  return run(["", "/host", "/programme"], slug, async () => {
    const { event } = await requireHost(slug);
    await updateEvent(event, parsed.data);
  });
}

/** Only the owner may delete, and only by typing the event's name. */
export async function deleteEventAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const typed = String(formData.get("confirm") ?? "").trim().toLowerCase();
  let name: string;
  try {
    const { event, viewer } = await requireHost(slug);
    if (viewer.role !== "owner") throw new ForbiddenError("Only the person who created the event can delete it");
    if (typed !== event.name.trim().toLowerCase()) throw new ForbiddenError("Type the event name exactly to confirm");
    await deleteEvent(event);
    name = event.name;
  } catch (err) {
    return { error: friendlyError(err) };
  }
  await clearSessionCookie(slug);
  redirect(`/?deleted=${encodeURIComponent(name)}`);
}

/** Any member except the owner can leave. Their link stops working and the cookie is cleared. */
export async function leaveEventAction(slug: string): Promise<void> {
  let name: string;
  try {
    const { event, viewer } = await requireViewer(slug);
    await leaveEvent(viewer);
    name = event.name;
  } catch (err) {
    friendlyError(err);
    redirect(`/e/${slug}`);
  }
  await clearSessionCookie(slug);
  redirect(`/?left=${encodeURIComponent(name)}`);
}

/* ---------- Guests ---------- */

export async function updateMemberAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = updateMemberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  return run(["/host"], slug, async () => {
    const { event } = await requireHost(slug);
    await updateMember(event, parsed.data);
  });
}

export async function restoreMemberAction(slug: string, formData: FormData): Promise<void> {
  const memberId = id.safeParse(formData.get("memberId"));
  if (!memberId.success) return;
  await runQuiet(slug, "/host", async () => {
    const { event } = await requireHost(slug);
    await restoreMember(event.id, memberId.data);
  });
}

export async function rotateLinkAction(slug: string, formData: FormData): Promise<void> {
  const memberId = id.safeParse(formData.get("memberId"));
  if (!memberId.success) return;
  await runQuiet(slug, "/host", async () => {
    const { event } = await requireHost(slug);
    await rotateInviteToken(event.id, memberId.data);
  });
}

export async function setAvatarAction(slug: string, formData: FormData): Promise<void> {
  const emoji = z.string().min(1).max(16).safeParse(formData.get("emoji"));
  if (!emoji.success) return;
  await runQuiet(slug, "", async () => {
    const { viewer } = await requireViewer(slug);
    await setMyAvatar(viewer, emoji.data);
  });
}

/* ---------- Shared checklist (packing / menu / to-do) ---------- */

export async function addListItemAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = listItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  return run(["/lists"], slug, async () => {
    const { event, viewer } = await requireViewer(slug);
    await addListItem(event, viewer, parsed.data.title);
  });
}

export async function claimItemAction(slug: string, formData: FormData): Promise<void> {
  const itemId = id.safeParse(formData.get("id"));
  if (!itemId.success) return;
  await runQuiet(slug, "/lists", async () => {
    const { event, viewer } = await requireViewer(slug);
    await toggleClaim(event, viewer, itemId.data);
  });
}

export async function doneItemAction(slug: string, formData: FormData): Promise<void> {
  const itemId = id.safeParse(formData.get("id"));
  if (!itemId.success) return;
  await runQuiet(slug, "/lists", async () => {
    const { event, viewer } = await requireViewer(slug);
    await toggleDone(event, viewer, itemId.data);
  });
}

export async function deleteItemAction(slug: string, formData: FormData): Promise<void> {
  const itemId = id.safeParse(formData.get("id"));
  if (!itemId.success) return;
  await runQuiet(slug, "/lists", async () => {
    const { event, viewer } = await requireViewer(slug);
    await deleteListItem(event, viewer, itemId.data);
  });
}

/* ---------- Seminar Q&A ---------- */

export async function askQuestionAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = questionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  return run(["/questions"], slug, async () => {
    const { event, viewer } = await requireViewer(slug);
    if (event.type !== "seminar") throw new ForbiddenError("Q&A is only for seminars");
    await askQuestion(event, viewer, parsed.data.body);
  });
}

export async function voteQuestionAction(slug: string, formData: FormData): Promise<void> {
  const qid = id.safeParse(formData.get("id"));
  if (!qid.success) return;
  await runQuiet(slug, "/questions", async () => {
    const { event, viewer } = await requireViewer(slug);
    await toggleQuestionVote(event, viewer, qid.data);
  });
}

export async function answerQuestionAction(slug: string, formData: FormData): Promise<void> {
  const qid = id.safeParse(formData.get("id"));
  if (!qid.success) return;
  await runQuiet(slug, "/questions", async () => {
    const { event } = await requireHost(slug);
    await toggleAnswered(event, qid.data);
  });
}

export async function deleteQuestionAction(slug: string, formData: FormData): Promise<void> {
  const qid = id.safeParse(formData.get("id"));
  if (!qid.success) return;
  await runQuiet(slug, "/questions", async () => {
    const { event, viewer } = await requireViewer(slug);
    await deleteQuestion(event, viewer, qid.data);
  });
}
