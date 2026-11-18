import { describe, expect, it } from "vitest";
import { EVENT_TYPES, THEMES, defaultThemeKey, isThemeKey, resolveTheme, themeToCssVars } from "./index";

/** WCAG relative luminance contrast ratio between two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, bl] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("themes", () => {
  it("has a default theme for every event type", () => {
    for (const type of EVENT_TYPES) {
      expect(THEMES[defaultThemeKey(type)].eventType).toBe(type);
    }
  });

  it("keeps every theme key equal to its record key", () => {
    for (const [key, theme] of Object.entries(THEMES)) {
      expect(theme.key).toBe(key);
    }
  });

  it("keeps body text readable on page and card backgrounds (WCAG AA 4.5:1)", () => {
    for (const theme of Object.values(THEMES)) {
      expect(contrast(theme.colors.foreground, theme.colors.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(theme.colors.foreground, theme.colors.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(theme.colors.primaryForeground, theme.colors.primary)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps muted text readable on cards (3:1 minimum for secondary text)", () => {
    for (const theme of Object.values(THEMES)) {
      expect(contrast(theme.colors.muted, theme.colors.surface)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("resolveTheme", () => {
  it("returns the event theme when there is no override", () => {
    expect(resolveTheme("shadi").key).toBe("shadi");
    expect(resolveTheme("trip", null).key).toBe("trip");
  });

  it("applies a valid sub-event override of the same event type", () => {
    expect(resolveTheme("shadi", "shadi-barat").key).toBe("shadi-barat");
  });

  it("ignores unknown overrides", () => {
    expect(resolveTheme("shadi", "nonsense").key).toBe("shadi");
  });

  it("ignores an override that belongs to another event type", () => {
    expect(resolveTheme("seminar", "shadi-barat").key).toBe("seminar");
  });
});

describe("helpers", () => {
  it("isThemeKey only accepts real keys", () => {
    expect(isThemeKey("shadi-mehndi")).toBe(true);
    expect(isThemeKey("toString")).toBe(false);
  });

  it("themeToCssVars exposes the colours as CSS variables", () => {
    const vars = themeToCssVars(THEMES.trip);
    expect(vars["--primary"]).toBe(THEMES.trip.colors.primary);
    expect(vars["--radius"]).toBe("1rem");
  });
});
