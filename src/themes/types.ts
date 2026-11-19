export type EventType = "shadi" | "trip" | "seminar" | "dawat";

/** Sub-event themes let one event shift mood, e.g. mehndi -> barat -> walima. */
export type ThemeKey =
  | "shadi"
  | "shadi-mehndi"
  | "shadi-barat"
  | "shadi-walima"
  | "trip"
  | "seminar"
  | "dawat";

export type MotionPreset = "festive" | "playful" | "calm";

export interface ThemeColors {
  /** Fill for inputs and other small controls (white). */
  background: string;
  /** The vivid colour behind every page; dark text stays readable on it. */
  backdrop: string;
  /** Cards, chat area. Kept calm so text stays readable. */
  surface: string;
  /** Main text. */
  foreground: string;
  /** Secondary text. */
  muted: string;
  /** Brand colour for buttons and highlights. */
  primary: string;
  /** Text on top of `primary`. */
  primaryForeground: string;
  /** Decorative accent: borders, badges, glow. */
  accent: string;
  /** Borders and dividers. */
  border: string;
}

/** The four jingle-truck colours of a theme. Used for bands, bunting, flowers and illustrations. */
export type Palette = [string, string, string, string];

export interface Theme {
  key: ThemeKey;
  eventType: EventType;
  /** Human label, English. */
  label: string;
  /** Human label, Urdu. */
  labelUrdu: string;
  colors: ThemeColors;
  /** Bright truck-art colours, decoration only (never used for text). */
  palette: Palette;
  /** CSS font-family stacks. */
  fonts: { heading: string; body: string };
  /** Corner radius in rem. */
  radius: number;
  motion: MotionPreset;
  /** Which avatar pack members of this event pick from. */
  avatarPack: AvatarPackKey;
  /** Greeting shown on the event home. */
  tagline: string;
}

export type AvatarPackKey = "shadi" | "trip" | "seminar" | "dawat";
