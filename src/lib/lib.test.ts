import { describe, expect, it } from "vitest";
import { AVATAR_PACKS, renderAvatar } from "./avatar";
import { isValidSlug, isValidToken, newEventSlug, newInviteToken, slugify } from "./ids";
import { addGuestSchema, createEventSchema } from "./validation";
import { inviteMessage, normalizePkPhone, whatsappLink } from "./whatsapp";

describe("ids", () => {
  it("slugifies names and falls back for non-latin input", () => {
    expect(slugify("Ayesha weds Bilal!")).toBe("ayesha-weds-bilal");
    expect(slugify("  Café   Dawat  ")).toBe("cafe-dawat");
    expect(slugify("شادی")).toBe("event");
  });

  it("makes unique, valid event slugs", () => {
    const a = newEventSlug("Naran Trip");
    const b = newEventSlug("Naran Trip");
    expect(a).toMatch(/^naran-trip-[a-z0-9]{5}$/);
    expect(a).not.toBe(b);
    expect(isValidSlug(a)).toBe(true);
  });

  it("generates unguessable 32-char url-safe tokens", () => {
    const t = newInviteToken();
    expect(t).toHaveLength(32);
    expect(isValidToken(t)).toBe(true);
    expect(newInviteToken()).not.toBe(t);
  });

  it("rejects malformed slugs and tokens", () => {
    expect(isValidSlug("../etc/passwd")).toBe(false);
    expect(isValidSlug("UPPER")).toBe(false);
    expect(isValidToken("short")).toBe(false);
    expect(isValidToken("a".repeat(31) + "!")).toBe(false);
  });
});

describe("avatar", () => {
  it("is deterministic for the same seed", () => {
    const a = renderAvatar({ pack: "shadi", seed: "member-1" });
    const b = renderAvatar({ pack: "shadi", seed: "member-1" });
    expect(a).toEqual(b);
  });

  it("only draws from the pack of the event", () => {
    for (let i = 0; i < 50; i++) {
      const { emoji } = renderAvatar({ pack: "trip", seed: `s${i}` });
      expect(AVATAR_PACKS.trip).toContain(emoji);
    }
  });

  it("honours a dress-up choice only if it belongs to the pack", () => {
    expect(renderAvatar({ pack: "dawat", seed: "x", parts: { emoji: "🍛" } }).emoji).toBe("🍛");
    expect(AVATAR_PACKS.dawat).toContain(
      renderAvatar({ pack: "dawat", seed: "x", parts: { emoji: "🧗" } }).emoji,
    );
  });
});

describe("whatsapp", () => {
  it("normalises Pakistani mobile numbers", () => {
    expect(normalizePkPhone("0300 1234567")).toBe("923001234567");
    expect(normalizePkPhone("+92 300 1234567")).toBe("923001234567");
    expect(normalizePkPhone("923001234567")).toBe("923001234567");
    expect(normalizePkPhone("0092-300-1234567")).toBe("923001234567");
    expect(normalizePkPhone("(0300) 123-4567")).toBe("923001234567");
  });

  it("rejects numbers that are not Pakistani mobiles", () => {
    expect(normalizePkPhone("042 35761234")).toBeNull();
    expect(normalizePkPhone("12345")).toBeNull();
    expect(normalizePkPhone("")).toBeNull();
  });

  it("builds a wa.me link, with or without a phone", () => {
    const msg = inviteMessage({ guestName: "Phuppo", eventName: "Shadi", link: "https://x.test/j/abc" });
    const withPhone = whatsappLink(msg, "0300 1234567");
    expect(withPhone.startsWith("https://wa.me/923001234567?text=")).toBe(true);
    expect(decodeURIComponent(withPhone.split("?text=")[1])).toBe(msg);
    expect(whatsappLink(msg).startsWith("https://wa.me/?text=")).toBe(true);
    expect(whatsappLink(msg, "bad number").startsWith("https://wa.me/?text=")).toBe(true);
  });
});

describe("validation", () => {
  it("cleans and validates a new event", () => {
    const r = createEventSchema.parse({
      name: "  Ayesha   weds Bilal ",
      type: "shadi",
      location: "",
      startsAt: "2027-02-14T18:00",
      ownerName: "Abbu",
    });
    expect(r.name).toBe("Ayesha weds Bilal");
    expect(r.location).toBeNull();
    // 18:00 in Pakistan (UTC+5) is 13:00 UTC, regardless of the server's timezone.
    expect(r.startsAt?.toISOString()).toBe("2027-02-14T13:00:00.000Z");
  });

  it("rejects bad event input", () => {
    expect(createEventSchema.safeParse({ name: "", type: "shadi", ownerName: "A" }).success).toBe(false);
    expect(createEventSchema.safeParse({ name: "X", type: "party", ownerName: "A" }).success).toBe(false);
    expect(
      createEventSchema.safeParse({ name: "X", type: "trip", ownerName: "A", startsAt: "not-a-date" }).success,
    ).toBe(false);
  });

  it("strips control characters from guest names and defaults the role", () => {
    const r = addGuestSchema.parse({ displayName: "Chachu\u0000 Kamran", side: "" });
    expect(r.displayName).toBe("Chachu Kamran");
    expect(r.role).toBe("guest");
    expect(r.side).toBeNull();
  });

  it("does not allow assigning the owner role through the add-guest form", () => {
    expect(addGuestSchema.safeParse({ displayName: "X", role: "owner" }).success).toBe(false);
  });
});
