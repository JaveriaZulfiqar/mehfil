import { THEMES } from "./themes";
import type { EventType, Theme, ThemeKey } from "./types";

export type { AvatarPackKey, EventType, MotionPreset, Palette, Theme, ThemeKey } from "./types";
export { THEMES };

export const EVENT_TYPES: EventType[] = ["shadi", "trip", "seminar", "dawat"];

/** The default theme for each event type. */
export function defaultThemeKey(eventType: EventType): ThemeKey {
  return eventType;
}

export function isThemeKey(value: string): value is ThemeKey {
  return Object.prototype.hasOwnProperty.call(THEMES, value);
}

/**
 * Resolve the theme for an event. A sub-event override (e.g. barat) wins when it
 * is valid and belongs to the same event type; otherwise the event's own theme.
 */
export function resolveTheme(eventType: EventType, subEventThemeKey?: string | null): Theme {
  if (subEventThemeKey && isThemeKey(subEventThemeKey)) {
    const override = THEMES[subEventThemeKey];
    if (override.eventType === eventType) return override;
  }
  return THEMES[defaultThemeKey(eventType)];
}

/** CSS custom properties for a theme, applied on the event layout root. */
export function themeToCssVars(theme: Theme): Record<`--${string}`, string> {
  const c = theme.colors;
  return {
    "--background": c.background,
    "--backdrop": c.backdrop,
    "--surface": c.surface,
    "--foreground": c.foreground,
    "--muted": c.muted,
    "--primary": c.primary,
    "--primary-foreground": c.primaryForeground,
    "--accent": c.accent,
    "--border": c.border,
    "--c1": theme.palette[0],
    "--c2": theme.palette[1],
    "--c3": theme.palette[2],
    "--c4": theme.palette[3],
    "--radius": `${theme.radius}rem`,
    "--font-heading": theme.fonts.heading,
    "--font-body": theme.fonts.body,
  };
}
