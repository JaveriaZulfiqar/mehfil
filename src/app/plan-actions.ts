"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { budgetItemSchema, expenseSchema, giftSchema, subEventSchema, trackSchema } from "@/lib/validation";
import type { Event } from "@/db/schema";
import { addExpense, deleteExpense } from "@/server/expenses";
import { friendlyError } from "@/server/errors";
import {
  addBudgetItem,
  addGift,
  deleteBudgetItem,
  deleteGift,
  setBudgetActual,
  toggleBudgetPaid,
  toggleGiftReturned,
} from "@/server/ledger";
import { addTrack, removeTrack, toggleVote } from "@/server/playlist";
import { addSubEvent, removeSubEvent } from "@/server/programme";
import { ForbiddenError, requireHost, requireViewer } from "@/server/session";
import type { FormState } from "./actions";

const id = z.string().uuid();

function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  const field = issue.path.length ? `${String(issue.path[0])}: ` : "";
  return `${field}${issue.message}`;
}

/** The gift ledger and budget exist for weddings only; the pages are hidden otherwise, and so are the actions. */
function requireShadi(event: Event) {
  if (event.type !== "shadi") throw new ForbiddenError("This is only available for a shadi");
}

/** Run a form action, turning expected failures into an inline message and anything else into a real error. */
async function run(slug: string, paths: string[], work: () => Promise<void>): Promise<FormState> {
  try {
    await work();
  } catch (err) {
    return { error: friendlyError(err) };
  }
  for (const p of paths) revalidatePath(`/e/${slug}${p}`);
  return { ok: true };
}

/** Same for buttons: they have nowhere to show an error, so expected failures are simply ignored. */
async function runQuiet(slug: string, path: string, work: () => Promise<void>): Promise<void> {
  try {
    await work();
  } catch (err) {
    friendlyError(err);
  }
  revalidatePath(`/e/${slug}${path}`);
}

/* ---------- Programme ---------- */

export async function addSubEventAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = subEventSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  return run(slug, ["", "/programme"], async () => {
    const { event } = await requireHost(slug);
    await addSubEvent(event, parsed.data);
  });
}

export async function removeSubEventAction(slug: string, formData: FormData): Promise<void> {
  const subId = id.safeParse(formData.get("id"));
  if (!subId.success) return;
  await runQuiet(slug, "/programme", async () => {
    const { event } = await requireHost(slug);
    await removeSubEvent(event, subId.data);
    revalidatePath(`/e/${slug}`);
  });
}

/* ---------- Neondra gift ledger (shadi, hosts only) ---------- */

export async function addGiftAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = giftSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  return run(slug, ["/gifts"], async () => {
    const { event } = await requireHost(slug);
    requireShadi(event);
    await addGift(event, parsed.data);
  });
}

export async function toggleGiftReturnedAction(slug: string, formData: FormData): Promise<void> {
  const giftId = id.safeParse(formData.get("id"));
  if (!giftId.success) return;
  await runQuiet(slug, "/gifts", async () => {
    const { event } = await requireHost(slug);
    requireShadi(event);
    await toggleGiftReturned(event, giftId.data);
  });
}

export async function deleteGiftAction(slug: string, formData: FormData): Promise<void> {
  const giftId = id.safeParse(formData.get("id"));
  if (!giftId.success) return;
  await runQuiet(slug, "/gifts", async () => {
    const { event } = await requireHost(slug);
    requireShadi(event);
    await deleteGift(event, giftId.data);
  });
}

/* ---------- Budget (shadi, hosts only) ---------- */

export async function addBudgetItemAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = budgetItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  return run(slug, ["/budget"], async () => {
    const { event } = await requireHost(slug);
    requireShadi(event);
    await addBudgetItem(event, parsed.data);
  });
}

export async function setBudgetActualAction(slug: string, formData: FormData): Promise<void> {
  const itemId = id.safeParse(formData.get("id"));
  if (!itemId.success) return;
  const raw = String(formData.get("actualPkr") ?? "").replace(/,/g, "").trim();
  const actual = raw === "" ? null : Number(raw);
  if (actual !== null && (!Number.isInteger(actual) || actual < 0 || actual > 1_000_000_000)) return;
  await runQuiet(slug, "/budget", async () => {
    const { event } = await requireHost(slug);
    requireShadi(event);
    await setBudgetActual(event, itemId.data, actual);
  });
}

export async function toggleBudgetPaidAction(slug: string, formData: FormData): Promise<void> {
  const itemId = id.safeParse(formData.get("id"));
  if (!itemId.success) return;
  await runQuiet(slug, "/budget", async () => {
    const { event } = await requireHost(slug);
    requireShadi(event);
    await toggleBudgetPaid(event, itemId.data);
  });
}

export async function deleteBudgetItemAction(slug: string, formData: FormData): Promise<void> {
  const itemId = id.safeParse(formData.get("id"));
  if (!itemId.success) return;
  await runQuiet(slug, "/budget", async () => {
    const { event } = await requireHost(slug);
    requireShadi(event);
    await deleteBudgetItem(event, itemId.data);
  });
}

/* ---------- Trip expenses (Hisaab) ---------- */

export async function addExpenseAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = expenseSchema.safeParse({
    description: formData.get("description"),
    amountPkr: formData.get("amountPkr"),
    paidById: formData.get("paidById"),
    shareWith: formData.getAll("shareWith"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  return run(slug, ["/expenses"], async () => {
    const { event, viewer } = await requireViewer(slug);
    if (event.type !== "trip") throw new ForbiddenError("Expenses are only available for a trip");
    await addExpense(event, viewer, parsed.data);
  });
}

export async function deleteExpenseAction(slug: string, formData: FormData): Promise<void> {
  const expenseId = id.safeParse(formData.get("id"));
  if (!expenseId.success) return;
  await runQuiet(slug, "/expenses", async () => {
    const { event, viewer } = await requireViewer(slug);
    await deleteExpense(event, viewer, expenseId.data);
  });
}

/* ---------- Playlist ---------- */

export async function addTrackAction(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = trackSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  return run(slug, ["/playlist"], async () => {
    const { event, viewer } = await requireViewer(slug);
    await addTrack(event, viewer, parsed.data.link);
  });
}

export async function voteTrackAction(slug: string, formData: FormData): Promise<void> {
  const trackId = id.safeParse(formData.get("id"));
  if (!trackId.success) return;
  await runQuiet(slug, "/playlist", async () => {
    const { event, viewer } = await requireViewer(slug);
    await toggleVote(event, viewer, trackId.data);
  });
}

export async function removeTrackAction(slug: string, formData: FormData): Promise<void> {
  const trackId = id.safeParse(formData.get("id"));
  if (!trackId.success) return;
  await runQuiet(slug, "/playlist", async () => {
    const { event, viewer } = await requireViewer(slug);
    await removeTrack(event, viewer, trackId.data);
  });
}
