/**
 * Creates four realistic demo events (shadi, trip, seminar, dawat) in the database named by DATABASE_URL, so a
 * reviewer can click around a populated app. Run with: npm run seed:demo
 * It only ever adds new events; it never touches existing ones.
 */
import { getDb } from "../src/db";
import { events } from "../src/db/schema";
import { createEvent } from "../src/server/events";
import { addExpense } from "../src/server/expenses";
import { addBudgetItem, addGift } from "../src/server/ledger";
import { addMember, getMemberByToken, setRsvp } from "../src/server/members";
import { ensureChannels, postMessage } from "../src/server/chat";
import { addListItem, toggleClaim } from "../src/server/lists";
import { addTrack } from "../src/server/playlist";
import { askQuestion } from "../src/server/questions";
import { addSubEvent } from "../src/server/programme";
import type { Event, Membership } from "../src/db/schema";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

async function ownerOf(token: string): Promise<{ event: Event; owner: Membership }> {
  const found = await getMemberByToken(token);
  if (!found) throw new Error("owner not found");
  return { event: found.event, owner: found.member };
}

function at(daysFromNow: number, hour: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  d.setUTCHours(hour - 5, 0, 0, 0); // Pakistan time is UTC+5
  return d;
}

async function seedShadi() {
  const created = await createEvent({
    name: "Ayesha & Hamza ki Shadi",
    type: "shadi",
    location: "Pearl Marquee, Lahore",
    startsAt: at(30, 19),
    ownerName: "Abbu Jee",
  });
  const { event, owner } = await ownerOf(created.ownerToken);

  const guests = [
    { displayName: "Phuppo Nasreen", side: "groom" as const },
    { displayName: "Chacha Aslam", side: "bride" as const },
    { displayName: "Sana Baji", side: "bride" as const },
    { displayName: "Bilal (Photographer)", role: "photographer" as const },
  ];
  const members: Membership[] = [];
  for (const g of guests) {
    members.push(await addMember(event, { role: "guest", phone: null, side: null, ...g }));
  }
  await setRsvp(members[0].id, "yes");
  await setRsvp(members[1].id, "maybe");

  await addSubEvent(event, { name: "Dholki night", startsAt: at(20, 20), endsAt: null, description: "Songs and sweets at home", themeKey: null });

  await addGift(event, { direction: "received", personName: "Chacha Aslam", relation: "Father's brother", kind: "cash", amountPkr: 11000, item: null, note: "Salami at nikah" });
  await addGift(event, { direction: "received", personName: "Phuppo Nasreen", relation: "Father's sister", kind: "item", amountPkr: null, item: "Gold set", note: null });
  await addGift(event, { direction: "given", personName: "Chacha Aslam", relation: "Father's brother", kind: "cash", amountPkr: 5100, item: null, note: "At his son's wedding, 2022" });

  await addBudgetItem(event, { category: "Catering", label: "Barat dinner, 300 guests", estimatedPkr: 450000, actualPkr: 480000, vendorName: "Lahori Dawat", vendorPhone: null });
  await addBudgetItem(event, { category: "Venue", label: "Pearl Marquee", estimatedPkr: 300000, actualPkr: null, vendorName: null, vendorPhone: null });
  await addBudgetItem(event, { category: "Photography", label: "Photo and video", estimatedPkr: 120000, actualPkr: null, vendorName: null, vendorPhone: null });

  const channels = await ensureChannels(event);
  const general = channels.find((c) => c.kind === "general")!;
  await postMessage(event, owner, general.id, "Assalam o alaikum sab ko! Yahan photos aur updates share karte rahein.");
  await postMessage(event, members[2], general.id, "Mehndi ka dress finalize ho gaya 🎉");

  console.log(`\nShadi: ${SITE}/e/${event.slug}`);
  console.log(`  Host link (owner):  ${SITE}/j/${created.ownerToken}`);
  console.log(`  Guest link (${members[0].displayName}): ${SITE}/j/${members[0].inviteToken}`);
}

async function seedTrip() {
  const created = await createEvent({
    name: "Hunza Road Trip",
    type: "trip",
    location: "Lahore to Hunza",
    startsAt: at(14, 6),
    ownerName: "Hamza",
  });
  const { event, owner } = await ownerOf(created.ownerToken);

  const friends = ["Ali", "Zainab", "Usman", "Mariam"];
  const members: Membership[] = [];
  for (const displayName of friends) {
    members.push(await addMember(event, { displayName, phone: null, role: "guest", side: null }));
  }
  const everyone = [owner, ...members];
  const ids = everyone.map((m) => m.id);

  await addSubEvent(event, { name: "Day 1: Lahore to Naran", startsAt: at(14, 6), endsAt: at(14, 20), description: "Leave at 6 sharp", themeKey: null });
  await addSubEvent(event, { name: "Day 2: Naran to Hunza", startsAt: at(15, 7), endsAt: null, description: null, themeKey: null });

  await addExpense(event, owner, { description: "Petrol at Motorway", amountPkr: 9000, paidById: owner.id, shareWith: ids });
  await addExpense(event, members[0], { description: "Dinner at Babusar", amountPkr: 6500, paidById: members[0].id, shareWith: ids });
  await addExpense(event, members[1], { description: "Hotel in Gilgit", amountPkr: 24000, paidById: members[1].id, shareWith: ids.slice(0, 4) });

  for (const link of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT"]) {
    await addTrack(event, owner, link).catch((e) => console.warn(`  (skipped a playlist song: ${e.message})`));
  }

  const channels = await ensureChannels(event);
  const general = channels.find((c) => c.kind === "general")!;
  await postMessage(event, owner, general.id, "Sab log raat 11 baje tak bag pack kar lein!");

  console.log(`\nTrip: ${SITE}/e/${event.slug}`);
  console.log(`  Host link (owner):  ${SITE}/j/${created.ownerToken}`);
}

async function seedSeminar() {
  const created = await createEvent({
    name: "AI & Cloud Seminar 2027",
    type: "seminar",
    location: "COMSATS Islamabad, Auditorium",
    startsAt: at(21, 10),
    ownerName: "Organiser Hira",
  });
  const { event, owner } = await ownerOf(created.ownerToken);
  await addMember(event, { displayName: "Dr. Asad", phone: null, role: "speaker", side: null });
  const students = [];
  for (const displayName of ["Fatima", "Hamza", "Noor"]) students.push(await addMember(event, { displayName, phone: null, role: "guest", side: null }));

  await addSubEvent(event, { name: "Keynote", startsAt: at(21, 10), endsAt: at(21, 11), description: "Hall A", themeKey: null });
  await addSubEvent(event, { name: "Workshop: Deploying on AWS", startsAt: at(21, 11), endsAt: at(21, 13), description: "Bring a laptop", themeKey: null });

  await askQuestion(event, students[0], "Will the slides be shared after the keynote?");
  await askQuestion(event, students[1], "How do we get started with cloud as a fresh graduate?");
  await askQuestion(event, students[2], "Is there a certificate for attendance?");
  await addListItem(event, owner, "Print name badges");
  const channels = await ensureChannels(event);
  const general = channels.find((c) => c.kind === "general")!;
  await postMessage(event, owner, general.id, "Welcome everyone! Registration opens at 9:30.");

  console.log(`\nSeminar: ${SITE}/e/${event.slug}`);
  console.log(`  Host link (owner):  ${SITE}/j/${created.ownerToken}`);
}

async function seedDawat() {
  const created = await createEvent({
    name: "Eid Milan Dawat",
    type: "dawat",
    location: "Nani's house, Rawalpindi",
    startsAt: at(7, 14),
    ownerName: "Ammi",
  });
  const { event, owner } = await ownerOf(created.ownerToken);
  const khala = await addMember(event, { displayName: "Khala Rubina", phone: null, role: "guest", side: null });
  await addMember(event, { displayName: "Chachu Kamran", phone: null, role: "guest", side: null });

  await addListItem(event, owner, "Chicken biryani");
  await addListItem(event, owner, "Kheer");
  await addListItem(event, owner, "Raita and salad");
  await addListItem(event, owner, "Chai and kahwa");
  const [first] = await (await import("../src/server/lists")).getList(event, owner);
  if (first) await toggleClaim(event, khala, first.id);

  console.log(`\nDawat: ${SITE}/e/${event.slug}`);
  console.log(`  Host link (owner):  ${SITE}/j/${created.ownerToken}`);
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (run via npm run seed:demo)");
  const before = (await getDb().select({ id: events.id }).from(events)).length;
  await seedShadi();
  await seedTrip();
  await seedSeminar();
  await seedDawat();
  console.log(`\nDone. Events in database: ${before} -> ${before + 4}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
