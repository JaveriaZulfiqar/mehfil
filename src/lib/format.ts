/** Events are held in Pakistan, so always show times in Pakistan time (also on UTC servers). */
export function formatEventDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
}

export const RSVP_LABEL: Record<string, string> = {
  pending: "Awaiting reply",
  yes: "Coming",
  no: "Can't make it",
  maybe: "Maybe",
};

/** Value for <input type="datetime-local"> in Pakistan time (UTC+5, no DST), so editing shows what was saved. */
export function toPkInput(date: Date | null): string {
  if (!date) return "";
  return new Date(date.getTime() + 5 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

/** Whole days from now until `date`, counted by Pakistan calendar day. Negative once it has passed. */
export function daysUntil(date: Date, now: Date = new Date()): number {
  const day = (d: Date) => Math.floor((d.getTime() + 5 * 60 * 60 * 1000) / 86_400_000);
  return day(date) - day(now);
}
