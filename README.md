# Mehfil · محفل

**Ek QR, poori mehfil.** One home for any Pakistani gathering: shadi, trip, seminar or family dawat. Full-quality
photos from everyone, team chat without sharing phone numbers, the schedule and the hisaab, all themed to the occasion.

> Status: Phase 1 of 6 (foundation). See [docs/PLAN.md](docs/PLAN.md) for the phases and stack decisions.

## Stack

Next.js (App Router, TypeScript) · Tailwind · Postgres + Drizzle ORM · Vercel · Vitest + GitHub Actions

## Run it locally

```bash
npm install
cp .env.example .env.local     # add DATABASE_URL when you have a Postgres database
npm run dev                    # http://localhost:3000
```

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Database migrations (once `DATABASE_URL` is set):

```bash
npm run db:generate
npm run db:migrate
```

## How the theming works

Every event type has a theme: plain JSON design tokens in [`src/themes`](src/themes). The event layout turns a theme into
CSS variables, and Tailwind reads those variables, so the whole app (colours, radius, fonts, avatars) changes with the
event. A wedding can switch theme per sub-event (mehndi, barat, walima). Tests check that every theme keeps text readable
(WCAG AA contrast).

## Privacy

Guest phone numbers are used only for invites and are never shown to other guests. Chat identity is the per-event display
name and avatar. Chat is not end-to-end encrypted.
