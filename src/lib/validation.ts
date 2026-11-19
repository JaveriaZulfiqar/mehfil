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

export const createEventSchema = z.object({
  name: cleanText(80),
  type: z.enum(EVENT_TYPES as [string, ...string[]]),
  location: optionalText(120),
  startsAt: z
    .string()
    .optional()
    // <input type="datetime-local"> has no timezone. Servers run in UTC, so pin it to Pakistan time (UTC+5, no DST).
    .transform((s) =>
      !s ? null : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) ? new Date(`${s}:00+05:00`) : new Date(s),
    )
    .refine((d) => d === null || !Number.isNaN(d.getTime()), "Invalid date"),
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

export const selfJoinSchema = z.object({ displayName: cleanText(60) });

export const rsvpSchema = z.object({ rsvp: z.enum(["yes", "no", "maybe"]) });

export type CreateEventInput = z.output<typeof createEventSchema>;
export type AddGuestInput = z.output<typeof addGuestSchema>;
