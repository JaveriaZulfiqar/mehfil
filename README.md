# Mehfil · محفل

**Ek QR, poori mehfil.** One home for any Pakistani gathering: shadi, trip, seminar or family dawat. Full-quality
photos from everyone, team chat without sharing phone numbers, the schedule and the hisaab, all themed to the occasion.

> Status: feature-complete and tested locally (unit tests, database integration tests, CI); deploy it to Vercel with the variables in `.env.example`. See [docs/PLAN.md](docs/PLAN.md) for the phases and
> the stack and limits.

## Stack

Next.js 16 (App Router, TypeScript) · Tailwind v4 · Supabase Postgres + Storage + Realtime · Drizzle ORM · Vercel · Vitest + GitHub Actions

## Run it locally

```bash
npm install
cp .env.example .env.local     # fill in the Supabase values (see the comments in the file)
npm run db:migrate             # create the tables
npm run setup:storage          # create the private photo bucket (once per Supabase project)
npm run seed:demo              # optional: four populated events (shadi, trip, seminar, dawat), prints host links
npm run dev                    # http://localhost:3000
```

```bash
npm run lint && npm run typecheck && npm test && npm run build
npm run test:db     # integration tests against the real database (needs DATABASE_URL; cleans up after itself)
```

Database migrations (once `DATABASE_URL` is set):

```bash
npm run db:generate
npm run db:migrate
```

## What is in it

| Area | What it does |
|---|---|
| Events | Shadi, trip, seminar or dawat. QR code and per-guest magic links, host-given display names, emoji avatars, WhatsApp invites |
| Photos | Camera or gallery upload straight to private storage, albums per function, live slideshow wall, host moderation |
| Chat | Channels per event and function, host-only announcements, reactions, near-instant updates |
| Neondra and budget | Shadi only, hosts only: who gave what and what is still to return, plus estimate vs actual budget |
| Hisaab | Trip: shared expenses with the fewest-payments settle-up |
| Playlist | Paste Spotify or YouTube links, vote, play in place |
| Programme | Timed schedule, with per-function colours for a wedding |
| Lists | Packing list (trip), who-brings-what (dawat), host-only to-do (any event) |
| Q&A | Seminar: ask the speakers, upvote, host marks answered |
| Host tools | Edit or restore guests, replace a link, edit event details, delete an event |
| App | Installable PWA with an offline page; truck-art themes on a white base for all four event types |

## How it fits together

```
Browser ──(server actions, route handlers)──> Next.js server ──> Postgres (Supabase, direct pooled connection)
   │                                               │
   ├─ signed upload URL ───────────────────────────┴──> Supabase Storage (private bucket, signed read URLs)
   └─ realtime "changed" ping <───────────────────────── Supabase Realtime (content-free broadcast)
```

The browser never reads the database directly: every table has row-level security with no policies. Identity is a
per-event cookie from the magic link, and each server action re-checks the member's role. Money is whole rupees
(integers); the settle-up is a greedy minimum-cash-flow algorithm (see `src/lib/money.ts`).

## Demo script (3 minutes)

1. `npm run seed:demo`, open the printed shadi host link. Show the themed home, the QR code and the guest list.
2. Photos: upload a picture, open the slideshow wall. Chat: send a message, watch it appear.
3. Neondra and Budget (hosts only). Then the trip's host link: Hisaab shows who pays whom, Playlist plays a song.
4. Open a guest link: the host-only tabs and phone numbers are not there.

## How the theming works

Every event type has a theme: plain JSON design tokens in [`src/themes`](src/themes). The event layout turns a theme into
CSS variables, and Tailwind reads those variables, so the whole app (colours, radius, fonts, avatars) changes with the
event. A wedding can switch theme per sub-event (mehndi, barat, walima). Tests check that every theme keeps text readable
(WCAG AA contrast).

## Privacy

Guest phone numbers are used only for invites and are never shown to other guests. Chat identity is the per-event display
name and avatar. Chat is not end-to-end encrypted.
