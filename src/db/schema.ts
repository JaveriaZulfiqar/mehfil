import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const eventTypeEnum = pgEnum("event_type", ["shadi", "trip", "seminar", "dawat"]);

export const roleEnum = pgEnum("member_role", [
  "owner",
  "cohost",
  "guest",
  "photographer",
  "speaker",
  "volunteer",
]);

export const sideEnum = pgEnum("member_side", ["bride", "groom"]);

export const rsvpEnum = pgEnum("rsvp_status", ["pending", "yes", "no", "maybe"]);

/** Avatar is small JSON so a person's look is stable without any upload. */
export type AvatarSpec = {
  pack: "shadi" | "trip" | "seminar" | "dawat";
  seed: string;
  /** Optional dress-up choices, e.g. { headwear: "sehra" }. */
  parts?: Record<string, string>;
};

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    /** Short, human-friendly id used in the QR code and share links. */
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    type: eventTypeEnum("type").notNull(),
    location: text("location"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    /** When true, anyone with the event QR/link can join by typing a name (seminars, trips). */
    joinOpen: boolean("join_open").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("events_slug_uq").on(t.slug)],
);

/** Mehndi, barat, walima; sessions of a seminar; days of a trip. */
export const subEvents = pgTable(
  "sub_events",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** Optional theme override, e.g. "shadi-barat". Validated in code. */
    themeKey: text("theme_key"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("sub_events_event_idx").on(t.eventId)],
);

/**
 * A person inside one event. There are no global accounts: identity is
 * per-event (display name + avatar), and the invite token is the magic link.
 * The phone number is never exposed to other members.
 */
export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    /** What the family calls them, set by the host. */
    displayName: text("display_name").notNull(),
    role: roleEnum("role").notNull().default("guest"),
    side: sideEnum("side"),
    rsvp: rsvpEnum("rsvp").notNull().default("pending"),
    /** Private. Host-only. */
    phone: text("phone"),
    /** Unguessable token for the personal magic link / QR. Revocable. */
    inviteToken: text("invite_token").notNull(),
    avatar: jsonb("avatar").$type<AvatarSpec>().notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("memberships_invite_token_uq").on(t.inviteToken),
    index("memberships_event_idx").on(t.eventId),
  ],
);

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type SubEvent = typeof subEvents.$inferSelect;
export type Membership = typeof memberships.$inferSelect;
export type NewMembership = typeof memberships.$inferInsert;
