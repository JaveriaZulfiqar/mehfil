/**
 * Integration tests against the real database. Opt in with: npm run test:db
 * Every test creates its own events and deletes them afterwards, so the database ends up as it started.
 */
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const RUN = process.env.RUN_DB_TESTS === "1";

if (RUN) {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // CI may provide the variables directly.
  }
}

// next/headers only works inside a request; the server modules import it for rate limiting and sessions.
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }));

describe.skipIf(!RUN)("database flows", () => {
  type Mods = {
    events: typeof import("@/server/events");
    members: typeof import("@/server/members");
    chat: typeof import("@/server/chat");
    lists: typeof import("@/server/lists");
    questions: typeof import("@/server/questions");
    expenses: typeof import("@/server/expenses");
    ledger: typeof import("@/server/ledger");
    playlist: typeof import("@/server/playlist");
    photos: typeof import("@/server/photos");
    admin: typeof import("@/server/event-admin");
    programme: typeof import("@/server/programme");
    rate: typeof import("@/server/rate-limit");
    dbMod: typeof import("@/db");
    schema: typeof import("@/db/schema");
  };
  let m: Mods;
  const created: string[] = []; // event ids to clean up

  beforeAll(async () => {
    m = {
      events: await import("@/server/events"),
      members: await import("@/server/members"),
      chat: await import("@/server/chat"),
      lists: await import("@/server/lists"),
      questions: await import("@/server/questions"),
      expenses: await import("@/server/expenses"),
      ledger: await import("@/server/ledger"),
      playlist: await import("@/server/playlist"),
      photos: await import("@/server/photos"),
      admin: await import("@/server/event-admin"),
      programme: await import("@/server/programme"),
      rate: await import("@/server/rate-limit"),
      dbMod: await import("@/db"),
      schema: await import("@/db/schema"),
    };
  });

  afterAll(async () => {
    if (!m) return;
    const { events } = m.schema;
    for (const id of created) await m.dbMod.getDb().delete(events).where(eq(events.id, id));
  });

  async function newEvent(type: "shadi" | "trip" | "seminar" | "dawat", name = `Test ${type}`) {
    const { event, ownerToken } = await m.events.createEvent({
      name,
      type,
      location: null,
      startsAt: null,
      ownerName: "Owner",
    });
    created.push(event.id);
    const owner = (await m.members.getMemberByToken(ownerToken))!.member;
    const guest = async (displayName: string, role: "guest" | "cohost" = "guest") =>
      m.members.addMember(event, { displayName, phone: null, role, side: null });
    return { event, owner, ownerToken, guest };
  }

  it("creates events with the right default functions per type", async () => {
    const shadi = await newEvent("shadi");
    expect((await m.events.listSubEvents(shadi.event.id)).map((s) => s.name)).toEqual(["Mehndi", "Barat", "Walima"]);
    const dawat = await newEvent("dawat");
    expect(await m.events.listSubEvents(dawat.event.id)).toHaveLength(0);
  });

  it("manages guests: edit, revoke, restore and replace links, never touching the owner", async () => {
    const { event, owner, guest } = await newEvent("shadi");
    const g = await guest("Phuppo");
    expect((await m.members.getMemberByToken(g.inviteToken))?.member.id).toBe(g.id);

    await m.members.updateMember(event, { memberId: g.id, displayName: "Phuppo Nasreen", phone: "0300", role: "photographer", side: "groom" });
    const edited = (await m.members.getMemberByToken(g.inviteToken))!.member;
    expect([edited.displayName, edited.role, edited.side]).toEqual(["Phuppo Nasreen", "photographer", "groom"]);

    await expect(
      m.members.updateMember(event, { memberId: owner.id, displayName: "Hacked", phone: null, role: "guest", side: null }),
    ).rejects.toThrow(/cannot be changed/);

    await m.members.revokeMember(event.id, g.id);
    expect(await m.members.getMemberByToken(g.inviteToken)).toBeNull();
    await m.members.restoreMember(event.id, g.id);
    expect(await m.members.getMemberByToken(g.inviteToken)).not.toBeNull();

    await m.members.rotateInviteToken(event.id, g.id);
    expect(await m.members.getMemberByToken(g.inviteToken)).toBeNull();

    // The owner can be neither revoked nor have their link replaced.
    await m.members.revokeMember(event.id, owner.id);
    await m.members.rotateInviteToken(event.id, owner.id);
    expect(await m.members.getMemberByToken(owner.inviteToken)).not.toBeNull();
  });

  it("lets a guest leave: the link stops working, the host sees it, the owner cannot leave, restore lets them back", async () => {
    const { event, owner, guest } = await newEvent("dawat");
    const g = await guest("Khala Rubina");

    await m.members.leaveEvent(g);
    expect(await m.members.getMemberByToken(g.inviteToken)).toBeNull();
    const asHostSees = (await m.members.listHostMembers(event.id)).find((x) => x.id === g.id)!;
    expect(asHostSees.leftAt).not.toBeNull();
    expect(asHostSees.revokedAt).not.toBeNull();
    // Others no longer see them in the guest list.
    expect((await m.members.listPublicMembers(event.id)).some((x) => x.id === g.id)).toBe(false);

    await expect(m.members.leaveEvent(owner)).rejects.toThrow(/delete the event/);
    expect(await m.members.getMemberByToken(owner.inviteToken)).not.toBeNull();

    await m.members.restoreMember(event.id, g.id);
    expect(await m.members.getMemberByToken(g.inviteToken)).not.toBeNull();
    expect((await m.members.listHostMembers(event.id)).find((x) => x.id === g.id)!.leftAt).toBeNull();
  });

  it("only lets a member pick an avatar from their own pack", async () => {
    const { owner } = await newEvent("trip");
    await m.members.setMyAvatar(owner, "🚙");
    await expect(m.members.setMyAvatar(owner, "👰")).rejects.toThrow(/avatars shown/);
  });

  it("chat: channels are idempotent, replies stay in their channel, unread dot follows the last visit", async () => {
    const { event, owner, guest } = await newEvent("shadi");
    const a = await m.chat.ensureChannels(event);
    const b = await m.chat.ensureChannels(event);
    expect(b).toHaveLength(a.length);
    expect(a.filter((c) => c.kind === "general")).toHaveLength(1);

    const general = a.find((c) => c.kind === "general")!;
    const announce = a.find((c) => c.kind === "announcement")!;
    const friend = await guest("Sana");
    const friendViewer = (await m.members.getMemberByToken(friend.inviteToken))!.member;

    await m.chat.postMessage(event, owner, general.id, "Salam");
    const first = (await m.chat.listMessages(event, owner, general.id)).at(-1)!;
    await m.chat.postMessage(event, friendViewer, general.id, "Walaikum", first.id);
    const msgs = await m.chat.listMessages(event, owner, general.id);
    expect(msgs.at(-1)!.replyTo?.id).toBe(first.id);
    expect(msgs.at(-1)!.replyTo?.snippet).toBe("Salam");

    // A reply target in another channel is refused.
    await m.chat.postMessage(event, owner, announce.id, "Notice");
    const notice = (await m.chat.listMessages(event, owner, announce.id)).at(-1)!;
    await expect(m.chat.postMessage(event, owner, general.id, "x", notice.id)).rejects.toThrow(/gone/);

    // Guests cannot post announcements.
    await expect(m.chat.postMessage(event, friendViewer, announce.id, "hi")).rejects.toThrow(/Only hosts/);

    // Unread: the owner has not looked yet; after marking seen it clears; a new message brings it back.
    expect(await m.chat.hasUnreadChat(event, owner)).toBe(true);
    await m.chat.markChatSeen(owner);
    const fresh = (await m.members.getMemberByToken(owner.inviteToken))!.member;
    expect(await m.chat.hasUnreadChat(event, fresh)).toBe(false);
    await new Promise((r) => setTimeout(r, 50));
    await m.chat.postMessage(event, friendViewer, general.id, "Anyone there?");
    expect(await m.chat.hasUnreadChat(event, fresh)).toBe(true);
    // Your own messages never count as unread for you.
    expect(await m.chat.hasUnreadChat(event, friendViewer)).toBe(true); // owner's earlier messages
  });

  it("lists: packing is open to everyone, to-dos are host-only, claims cannot be stolen", async () => {
    const trip = await newEvent("trip");
    const sana = await trip.guest("Sana");
    const ali = await trip.guest("Ali");
    await m.lists.addListItem(trip.event, sana, "Power bank");
    const [item] = await m.lists.getList(trip.event, sana);
    expect(item.title).toBe("Power bank");

    await m.lists.toggleClaim(trip.event, sana, item.id);
    await expect(m.lists.toggleClaim(trip.event, ali, item.id)).rejects.toThrow(/already taken/);
    await m.lists.toggleClaim(trip.event, trip.owner, item.id); // a host may release anyone's
    expect((await m.lists.getList(trip.event, ali))[0].assigneeId).toBeNull();

    await m.lists.toggleDone(trip.event, ali, item.id);
    expect((await m.lists.getList(trip.event, ali))[0].done).toBe(true);
    await expect(m.lists.deleteListItem(trip.event, ali, item.id)).rejects.toThrow(/Only the person/);
    await m.lists.deleteListItem(trip.event, sana, item.id);

    const shadi = await newEvent("shadi");
    const cousin = await shadi.guest("Cousin");
    await expect(m.lists.addListItem(shadi.event, cousin, "Book DJ")).rejects.toThrow(/Only hosts/);
    await m.lists.addListItem(shadi.event, shadi.owner, "Book DJ");
    expect(await m.lists.getList(shadi.event, shadi.owner)).toHaveLength(1);
  });

  it("seminar Q&A: votes toggle, answered questions sink, only hosts mark answered", async () => {
    const { event, owner, guest } = await newEvent("seminar");
    const fatima = await guest("Fatima");
    await m.questions.askQuestion(event, fatima, "Slides?");
    await m.questions.askQuestion(event, owner, "Certificate?");
    let qs = await m.questions.listQuestions(event, owner);
    const slides = qs.find((q) => q.body === "Slides?")!;
    const cert = qs.find((q) => q.body === "Certificate?")!;
    expect(slides.votes).toBe(1);

    await m.questions.toggleQuestionVote(event, owner, slides.id);
    qs = await m.questions.listQuestions(event, owner);
    expect(qs[0].id).toBe(slides.id);
    expect(qs.find((q) => q.id === slides.id)!.votes).toBe(2);
    await m.questions.toggleQuestionVote(event, owner, slides.id);
    expect((await m.questions.listQuestions(event, owner)).find((q) => q.id === slides.id)!.votes).toBe(1);

    await m.questions.toggleAnswered(event, slides.id);
    qs = await m.questions.listQuestions(event, owner);
    expect(qs.at(-1)!.id).toBe(slides.id);
    await expect(m.questions.deleteQuestion(event, fatima, cert.id)).rejects.toThrow(/Only the asker/);
  });

  it("trip expenses: shares add up, balances net to zero, settle-up clears everyone", async () => {
    const { event, owner, guest } = await newEvent("trip");
    const ali = await guest("Ali");
    const zara = await guest("Zara");
    const all = [owner.id, ali.id, zara.id];
    await m.expenses.addExpense(event, owner, { description: "Petrol", amountPkr: 1000, paidById: owner.id, shareWith: all });
    await m.expenses.addExpense(event, ali, { description: "Dinner", amountPkr: 500, paidById: ali.id, shareWith: [ali.id, zara.id] });

    // Guests may only record their own payments.
    await expect(
      m.expenses.addExpense(event, ali, { description: "Fake", amountPkr: 10, paidById: zara.id, shareWith: all }),
    ).rejects.toThrow(/your own/);

    const h = await m.expenses.getHisaab(event, owner);
    expect(h.totalPkr).toBe(1500);
    expect(h.people.reduce((s, p) => s + p.balance, 0)).toBe(0);
    // 1000 split three ways leaves one spare rupee, which goes to whoever sorts first, so allow 1 rupee either way.
    const bal = Object.fromEntries(h.people.map((p) => [p.name, p.balance]));
    expect(Math.abs(bal.Owner - 667)).toBeLessThanOrEqual(1);
    expect(Math.abs(bal.Ali - -83)).toBeLessThanOrEqual(1);
    expect(Math.abs(bal.Zara - -584)).toBeLessThanOrEqual(1);
    // Paying the suggested transfers leaves everyone at zero.
    const after = new Map(h.people.map((p) => [p.id, p.balance]));
    for (const t of h.transfers) {
      after.set(t.from, after.get(t.from)! + t.amountPkr);
      after.set(t.to, after.get(t.to)! - t.amountPkr);
    }
    expect([...after.values()].every((v) => v === 0)).toBe(true);
  });

  it("playlist: rejects non-music links and duplicates, votes toggle, only owner or host removes", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("offline");
    });
    try {
      const { event, owner, guest } = await newEvent("dawat");
      const khala = await guest("Khala");
      await expect(m.playlist.addTrack(event, owner, "https://evil.example/x")).rejects.toThrow(/Spotify/);
      await m.playlist.addTrack(event, owner, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
      await expect(m.playlist.addTrack(event, khala, "https://youtu.be/dQw4w9WgXcQ")).rejects.toThrow(/already/);

      let tracks = await m.playlist.listTracks(event, khala);
      expect(tracks).toHaveLength(1);
      expect(tracks[0].embedUrl).toContain("youtube");
      await m.playlist.toggleVote(event, khala, tracks[0].id);
      tracks = await m.playlist.listTracks(event, khala);
      expect([tracks[0].votes, tracks[0].voted]).toEqual([2, true]);
      await expect(m.playlist.removeTrack(event, khala, tracks[0].id)).rejects.toThrow(/Only the person/);
      await m.playlist.removeTrack(event, owner, tracks[0].id);
      expect(await m.playlist.listTracks(event, owner)).toHaveLength(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("photos: likes toggle per person, captions only by the uploader or a host", async () => {
    const { event, owner, guest } = await newEvent("shadi");
    const sana = await guest("Sana");
    const lina = await guest("Lina");
    const { photos } = m.schema;
    const [row] = await m.dbMod
      .getDb()
      .insert(photos)
      .values({ eventId: event.id, uploaderId: sana.id, status: "ready", width: 10, height: 10, bytes: 10 })
      .returning();

    await m.photos.toggleLike(event, lina, row.id);
    await m.photos.toggleLike(event, owner, row.id);
    await m.photos.toggleLike(event, owner, row.id); // un-like
    const [p] = await m.dbMod.getDb().select().from(photos).where(eq(photos.id, row.id));
    expect(p.id).toBe(row.id);
    const likes = await m.dbMod.getDb().select().from(m.schema.photoLikes).where(eq(m.schema.photoLikes.photoId, row.id));
    expect(likes.map((l) => l.membershipId)).toEqual([lina.id]);

    await expect(m.photos.setCaption(event, lina, row.id, "mine now")).rejects.toThrow(/Only the person/);
    await m.photos.setCaption(event, sana, row.id, "  Mehndi   night \n ");
    await m.photos.setCaption(event, owner, row.id, "Mehndi night!");
    const [after] = await m.dbMod.getDb().select().from(photos).where(and(eq(photos.id, row.id)));
    expect(after.caption).toBe("Mehndi night!");
  });

  it("programme and ledger: theme overrides must belong to the event type; gifts and budget store correctly", async () => {
    const { event } = await newEvent("shadi");
    await m.programme.addSubEvent(event, { name: "Rukhsati", startsAt: null, endsAt: null, description: null, themeKey: "trip" });
    await m.programme.addSubEvent(event, { name: "Dholki", startsAt: null, endsAt: null, description: null, themeKey: "shadi-mehndi" });
    const subs = await m.events.listSubEvents(event.id);
    expect(subs.find((s) => s.name === "Rukhsati")!.themeKey).toBeNull();
    expect(subs.find((s) => s.name === "Dholki")!.themeKey).toBe("shadi-mehndi");

    await m.ledger.addGift(event, { direction: "received", personName: "Chacha", relation: null, kind: "cash", amountPkr: 5100, item: null, note: null });
    await m.ledger.addBudgetItem(event, { category: "Catering", label: "Dinner", estimatedPkr: 100, actualPkr: null, vendorName: null, vendorPhone: null });
    expect((await m.ledger.listGifts(event.id))[0].amountPkr).toBe(5100);
    expect((await m.ledger.listBudget(event.id))).toHaveLength(1);
  });

  it("rate limits trip after the allowed number of hits", async () => {
    const key = `test:${crypto.randomUUID()}`;
    await m.rate.enforce(key, 2, 60);
    await m.rate.enforce(key, 2, 60);
    await expect(m.rate.enforce(key, 2, 60)).rejects.toThrow(/Too many/);
    await m.dbMod.getDb().delete(m.schema.rateLimits).where(eq(m.schema.rateLimits.key, key));
  });

  it("deleting an event removes everything that belonged to it", async () => {
    const { event, owner, guest } = await newEvent("trip");
    const ali = await guest("Ali");
    await m.chat.ensureChannels(event);
    await m.expenses.addExpense(event, ali, { description: "Tea", amountPkr: 100, paidById: ali.id, shareWith: [ali.id, owner.id] });
    await m.admin.deleteEvent(event);
    const db = m.dbMod.getDb();
    const { memberships, channels, expenses, events } = m.schema;
    expect(await db.select().from(events).where(eq(events.id, event.id))).toHaveLength(0);
    expect(await db.select().from(memberships).where(eq(memberships.eventId, event.id))).toHaveLength(0);
    expect(await db.select().from(channels).where(eq(channels.eventId, event.id))).toHaveLength(0);
    expect(await db.select().from(expenses).where(eq(expenses.eventId, event.id))).toHaveLength(0);
  });

  it("updates event details without changing its type", async () => {
    const { event } = await newEvent("seminar");
    await m.admin.updateEvent(event, { name: "Renamed", location: "Hall B", startsAt: new Date("2027-01-01T05:00:00Z") });
    const fresh = (await m.events.getEventBySlug(event.slug))!;
    expect([fresh.name, fresh.location, fresh.type]).toEqual(["Renamed", "Hall B", "seminar"]);
  });
});
