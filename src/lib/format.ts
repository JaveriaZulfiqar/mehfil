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
