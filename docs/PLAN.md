# Mehfil: build plan (2 days, 6 phases)

**Mehfil** is a shared home for any Pakistani gathering: shadi, trip, seminar, family dawat. One QR, one chat, one photo
album, one plan, one place for the money side. The whole app re-themes itself to the event type.

## Stack (and why)

| Layer | Choice | Why |
|---|---|---|
| App + API | Next.js (App Router) + TypeScript | One deployable on Vercel; server actions and route handlers act as the backend |
| Hosting | Vercel | Zero-config deploys from GitHub, preview URLs, stays online for visitors |
| Database | Postgres (Supabase or Neon) via Drizzle ORM | Relational model fits events, guests, ledger; Drizzle is light on serverless |
| Real-time chat | Supabase Realtime (or Pusher/Ably) | Vercel functions cannot hold WebSocket connections, so use a managed channel |
| Photo storage | Supabase Storage or Vercel Blob, direct-to-storage upload | Server never carries the photo bytes |
| Styling | Tailwind + CSS variables from theme JSON | Theme engine re-skins the whole app per event type |
| Tests / CI | Vitest + GitHub Actions | Typecheck, lint, tests, build on every push |

**Why not AWS:** a separate NestJS/Socket.IO/Redis/EC2 setup is the "right" architecture at scale, but it needs servers,
a domain, TLS and ops work we do not have time for. Vercel keeps the live link permanent and free. The server code is
still layered (`services/`, `db/`, `themes/`) so it reads as a proper backend.

## Phases

| # | Phase | Ships | Target |
|---|---|---|---|
| 1 | ✅ **Foundation** | Repo, Next.js, DB schema + migrations, theme engine (Shadi / Trip / Seminar / Dawat tokens), health check, CI, live Vercel deploy | Day 1 AM |
| 2 | ✅ **Events and guests** | Create event by type, sub-events (mehndi, barat, walima), guests with host-given display names, avatar packs, magic-link join, QR code, WhatsApp `wa.me` RSVP | Day 1 PM |
| 3 | ✅ **Photo camera** | QR scan opens camera upload, direct-to-storage upload with retry, albums per sub-event, gallery, host moderation, live slideshow | Day 1 night |
| 4 | ✅ **Team chat** | Channels per event and sub-event, announcements (host only), reactions, role badges, avatars, real-time | Day 2 AM |
| 5 | ✅ **Event modules** | Shadi: neondra gift ledger and budget. Trip: expense split with settle-up. Seminar: agenda. Mehfil Playlist: suggest links and vote | Day 2 PM |
| 6 | ✅ **Polish and ship** (rate limits, seed script, README; demo video script and Vercel deploy still to do) | Themed polish, seeded demo event, Urdu/RTL basics, tests, README with architecture diagram, demo video script | Day 2 night |

## Out of scope for the 2-day build

Live video room (LiveKit/Jitsi), face matching, offline trips mode, Spotify OAuth (see note below), payments.

**Spotify note:** the Web API's development mode is restricted (Premium needed, very few allowlisted users), so the
playlist feature uses pasted Spotify/YouTube links plus oEmbed, and in-app voting. No Spotify login.

## Privacy defaults

Guest phone numbers are used only for invites and are never shown to other guests. Chat identity is the per-event
display name and avatar. Chat is not end-to-end encrypted and must not be described as such.
