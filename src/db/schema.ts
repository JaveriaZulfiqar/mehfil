import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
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

export const photoStatusEnum = pgEnum("photo_status", ["pending", "ready", "hidden"]);
export const channelKindEnum = pgEnum("channel_kind", ["general", "announcement", "sub_event"]);
export const giftKindEnum = pgEnum("gift_kind", ["cash", "item"]);
export const giftDirectionEnum = pgEnum("gift_direction", ["received", "given"]);
export const trackStatusEnum = pgEnum("track_status", ["pending", "approved"]);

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
).enableRLS();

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
    endsAt: timestamp("ends_at", { withTimezone: true }),
    description: text("description"),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("sub_events_event_idx").on(t.eventId)],
).enableRLS();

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
    /** Set when the person left the mehfil themselves (they are also revoked, so the old link stops working). */
    leftAt: timestamp("left_at", { withTimezone: true }),
    /** When this person last opened the chat; used for the "new messages" dot. */
    chatSeenAt: timestamp("chat_seen_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("memberships_invite_token_uq").on(t.inviteToken),
    index("memberships_event_idx").on(t.eventId),
  ],
).enableRLS();

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type SubEvent = typeof subEvents.$inferSelect;
export type Membership = typeof memberships.$inferSelect;
export type NewMembership = typeof memberships.$inferInsert;

/* ---------- Phase 3: photos ---------- */

export const photos = pgTable(
  "photos",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    subEventId: uuid("sub_event_id").references(() => subEvents.id, { onDelete: "set null" }),
    uploaderId: uuid("uploader_id").references(() => memberships.id, { onDelete: "set null" }),
    /** pending until the browser confirms the upload finished; hidden by a host or the uploader. */
    status: photoStatusEnum("status").notNull().default("pending"),
    width: integer("width"),
    height: integer("height"),
    bytes: integer("bytes"),
    caption: text("caption"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("photos_event_created_idx").on(t.eventId, t.createdAt)],
).enableRLS();

export const photoLikes = pgTable(
  "photo_likes",
  {
    photoId: uuid("photo_id").notNull().references(() => photos.id, { onDelete: "cascade" }),
    membershipId: uuid("membership_id").notNull().references(() => memberships.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.photoId, t.membershipId] })],
).enableRLS();

/* ---------- Phase 4: chat ---------- */

export const channels = pgTable(
  "channels",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    subEventId: uuid("sub_event_id").references(() => subEvents.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: channelKindEnum("kind").notNull(),
    /** Unguessable name of the realtime broadcast topic. Only handed to members of the event. */
    realtimeKey: text("realtime_key").notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [
    index("channels_event_idx").on(t.eventId),
    // One general / announcement channel per event, and one channel per sub-event.
    uniqueIndex("channels_event_kind_uq").on(t.eventId, t.kind).where(sql`${t.subEventId} is null`),
    uniqueIndex("channels_sub_event_uq").on(t.subEventId),
  ],
).enableRLS();

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    channelId: uuid("channel_id").notNull().references(() => channels.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id").references(() => memberships.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    /** The message this one answers (a quoted reply). Cleared if that message is ever hard-deleted. */
    replyToId: uuid("reply_to_id").references((): AnyPgColumn => messages.id, { onDelete: "set null" }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_channel_created_idx").on(t.channelId, t.createdAt)],
).enableRLS();

export const messageReactions = pgTable(
  "message_reactions",
  {
    messageId: uuid("message_id").notNull().references(() => messages.id, { onDelete: "cascade" }),
    membershipId: uuid("membership_id").notNull().references(() => memberships.id, { onDelete: "cascade" }),
    emoji: text("emoji").notNull(),
  },
  (t) => [primaryKey({ columns: [t.messageId, t.membershipId, t.emoji] })],
).enableRLS();

/* ---------- Phase 5: money, programme, playlist ---------- */

/** Neondra / salami ledger. Private to hosts: it is the family's record, not for guests. */
export const gifts = pgTable(
  "gifts",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    direction: giftDirectionEnum("direction").notNull().default("received"),
    /** Free text on purpose: the giver is often not a guest in the app. */
    personName: text("person_name").notNull(),
    relation: text("relation"),
    kind: giftKindEnum("kind").notNull().default("cash"),
    amountPkr: integer("amount_pkr"),
    item: text("item"),
    note: text("note"),
    /** Received gifts that the family has already returned in kind. */
    reciprocated: boolean("reciprocated").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("gifts_event_idx").on(t.eventId)],
).enableRLS();

export const budgetItems = pgTable(
  "budget_items",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    label: text("label").notNull(),
    estimatedPkr: integer("estimated_pkr").notNull().default(0),
    actualPkr: integer("actual_pkr"),
    paid: boolean("paid").notNull().default(false),
    vendorName: text("vendor_name"),
    vendorPhone: text("vendor_phone"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("budget_items_event_idx").on(t.eventId)],
).enableRLS();

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    paidById: uuid("paid_by_id").notNull().references(() => memberships.id, { onDelete: "cascade" }),
    amountPkr: integer("amount_pkr").notNull(),
    description: text("description").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("expenses_event_idx").on(t.eventId)],
).enableRLS();

export const expenseShares = pgTable(
  "expense_shares",
  {
    expenseId: uuid("expense_id").notNull().references(() => expenses.id, { onDelete: "cascade" }),
    membershipId: uuid("membership_id").notNull().references(() => memberships.id, { onDelete: "cascade" }),
    sharePkr: integer("share_pkr").notNull(),
  },
  (t) => [primaryKey({ columns: [t.expenseId, t.membershipId] })],
).enableRLS();

export const playlistTracks = pgTable(
  "playlist_tracks",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    subEventId: uuid("sub_event_id").references(() => subEvents.id, { onDelete: "set null" }),
    provider: text("provider").notNull(),
    externalId: text("external_id").notNull(),
    url: text("url").notNull(),
    title: text("title").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    addedById: uuid("added_by_id").references(() => memberships.id, { onDelete: "set null" }),
    status: trackStatusEnum("status").notNull().default("approved"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("playlist_tracks_unique").on(t.eventId, t.provider, t.externalId),
    index("playlist_tracks_event_idx").on(t.eventId),
  ],
).enableRLS();

export const trackVotes = pgTable(
  "track_votes",
  {
    trackId: uuid("track_id").notNull().references(() => playlistTracks.id, { onDelete: "cascade" }),
    membershipId: uuid("membership_id").notNull().references(() => memberships.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.trackId, t.membershipId] })],
).enableRLS();

/* ---------- Event-type extras ---------- */

export const listKindEnum = pgEnum("list_kind", ["packing", "dish", "todo"]);

/** Shared checklists: packing list (trip), who-brings-which-dish (dawat), host to-dos (shadi, seminar). */
export const listItems = pgTable(
  "list_items",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    kind: listKindEnum("kind").notNull(),
    title: text("title").notNull(),
    /** Who has taken it on ("I'll bring the biryani"). */
    assigneeId: uuid("assignee_id").references(() => memberships.id, { onDelete: "set null" }),
    done: boolean("done").notNull().default(false),
    createdById: uuid("created_by_id").references(() => memberships.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("list_items_event_idx").on(t.eventId, t.kind)],
).enableRLS();

/** Seminar Q&A: attendees ask, everyone upvotes, hosts mark questions answered. */
export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    askerId: uuid("asker_id").references(() => memberships.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    answered: boolean("answered").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("questions_event_idx").on(t.eventId, t.createdAt)],
).enableRLS();

export const questionVotes = pgTable(
  "question_votes",
  {
    questionId: uuid("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
    membershipId: uuid("membership_id").notNull().references(() => memberships.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.questionId, t.membershipId] })],
).enableRLS();

/* ---------- Phase 6: abuse protection ---------- */

/** Fixed-window counters, e.g. "create-event:<ip hash>". Cheap and good enough for a small app. */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
}).enableRLS();

export type Photo = typeof photos.$inferSelect;
export type Channel = typeof channels.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Gift = typeof gifts.$inferSelect;
export type BudgetItem = typeof budgetItems.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type PlaylistTrack = typeof playlistTracks.$inferSelect;
export type ListItem = typeof listItems.$inferSelect;
export type Question = typeof questions.$inferSelect;
