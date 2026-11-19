import { z } from "zod";
import { EVENT_TYPES } from "@/themes";

/** Collapse whitespace and strip control characters; names are shown to other guests. */
const cleanText = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1, "Required").max(max, `Max ${max} characters`));

const optionalText = (max: number) =>
  z
    .string()
    .optional()
    .transform((s) => (s ?? "").replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max, `Max ${max} characters`))
    .transform((s) => (s === "" ? null : s));


/**
 * <input type="datetime-local"> has no timezone. Servers run in UTC, so pin it to Pakistan time
 * (UTC+5, no DST). Empty means "not set".
 */
const pkDateTime = z
  .string()
  .optional()
  .transform((s) =>
    !s ? null : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) ? new Date(`${s}:00+05:00`) : new Date(s),
  )
  .refine((d) => d === null || !Number.isNaN(d.getTime()), "Invalid date");

/** Whole rupees from a form field. Empty string means "not given". */
const rupees = (max = 1_000_000_000) =>
  z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : Number(v.replace(/,/g, ""))) : v),
    z.number().int("Whole rupees only").min(0).max(max),
  );
const optionalRupees = () => rupees().optional().transform((n) => n ?? null);

export const createEventSchema = z.object({
  name: cleanText(80),
  type: z.enum(EVENT_TYPES as [string, ...string[]]),
  location: optionalText(120),
  startsAt: pkDateTime,
  ownerName: cleanText(60),
});

export const addGuestSchema = z.object({
  displayName: cleanText(60),
  phone: optionalText(24),
  role: z.enum(["guest", "cohost", "photographer", "speaker", "volunteer"]).default("guest"),
  side: z
    .enum(["bride", "groom", ""])
    .optional()
    .transform((s) => (s ? s : null)),
});

export const updateEventSchema = createEventSchema.omit({ type: true, ownerName: true });

export const updateMemberSchema = z.object({
  memberId: z.string().uuid(),
  displayName: cleanText(60),
  phone: optionalText(24),
  role: z.enum(["guest", "cohost", "photographer", "speaker", "volunteer"]),
  side: z
    .enum(["bride", "groom", ""])
    .optional()
    .transform((s) => (s ? s : null)),
});

export const listItemSchema = z.object({ title: cleanText(80) });
export const questionSchema = z.object({ body: cleanText(300) });

export const selfJoinSchema = z.object({ displayName: cleanText(60) });

export const rsvpSchema = z.object({ rsvp: z.enum(["yes", "no", "maybe"]) });

export type UpdateEventInput = z.output<typeof updateEventSchema>;
export type UpdateMemberInput = z.output<typeof updateMemberSchema>;
export type CreateEventInput = z.output<typeof createEventSchema>;
export type AddGuestInput = z.output<typeof addGuestSchema>;

export const subEventSchema = z
  .object({
    name: cleanText(60),
    startsAt: pkDateTime,
    endsAt: pkDateTime,
    description: optionalText(300),
    themeKey: z.string().max(30).optional().transform((v) => (v ? v : null)),
  })
  .refine((v) => !v.startsAt || !v.endsAt || v.endsAt >= v.startsAt, { message: "End must be after the start", path: ["endsAt"] });

export const giftSchema = z
  .object({
    direction: z.enum(["received", "given"]).default("received"),
    personName: cleanText(80),
    relation: optionalText(40),
    kind: z.enum(["cash", "item"]).default("cash"),
    amountPkr: optionalRupees(),
    item: optionalText(120),
    note: optionalText(200),
  })
  .refine((g) => g.kind !== "cash" || g.amountPkr !== null, { message: "Enter the amount", path: ["amountPkr"] })
  .refine((g) => g.kind !== "item" || g.item !== null, { message: "Describe the gift", path: ["item"] });

export const budgetItemSchema = z.object({
  category: cleanText(40),
  label: cleanText(80),
  estimatedPkr: rupees(),
  actualPkr: optionalRupees(),
  vendorName: optionalText(60),
  vendorPhone: optionalText(24),
});

export const expenseSchema = z.object({
  description: cleanText(80),
  amountPkr: rupees().refine((n) => n > 0, "Enter the amount"),
  paidById: z.string().uuid(),
  /** Ids of the people sharing the cost. */
  shareWith: z.array(z.string().uuid()).min(1, "Pick at least one person"),
});

export const trackSchema = z.object({ link: z.string().trim().min(1, "Paste a Spotify or YouTube link").max(300) });

export type SubEventInput = z.output<typeof subEventSchema>;
export type GiftInput = z.output<typeof giftSchema>;
export type BudgetItemInput = z.output<typeof budgetItemSchema>;
export type ExpenseInput = z.output<typeof expenseSchema>;
