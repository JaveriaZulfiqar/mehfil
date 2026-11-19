import type { EventType } from "@/themes";

export interface DefaultSubEvent {
  name: string;
  /** Optional theme override key, validated by `resolveTheme`. */
  themeKey: string | null;
}

/** Sub-events created with a new event. The host can rename or add more later. */
export const DEFAULT_SUB_EVENTS: Record<EventType, DefaultSubEvent[]> = {
  shadi: [
    { name: "Mehndi", themeKey: "shadi-mehndi" },
    { name: "Barat", themeKey: "shadi-barat" },
    { name: "Walima", themeKey: "shadi-walima" },
  ],
  trip: [{ name: "Day 1", themeKey: null }],
  seminar: [{ name: "Main session", themeKey: null }],
  dawat: [],
};

export const MAX_PHOTOS_PER_EVENT = 3000;
export const MAX_PHOTO_BYTES = 20 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"] as const;

/** Hard cap on people per event so open self-join cannot be used to flood the database. */
export const MAX_MEMBERS_PER_EVENT = 500;
