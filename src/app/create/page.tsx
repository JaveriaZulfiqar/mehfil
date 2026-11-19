import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { HeroArt, Jhalar, TruckBand } from "@/components/truck-art";
import { EVENT_TYPES, THEMES, themeToCssVars } from "@/themes";
import type { CSSProperties } from "react";
import { createEventAction } from "../actions";

export const metadata: Metadata = { title: "Create an event · Mehfil" };

const input =
  "mt-1 w-full rounded-[var(--radius)] border-2 border-border bg-white px-3 py-2 text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary";

const BLURB: Record<string, { emoji: string; what: string; has: string }> = {
  shadi: {
    emoji: "💍",
    what: "Mehndi, barat, walima",
    has: "Each function in its own colours, Neondra gift ledger, budget, bride and groom sides",
  },
  trip: {
    emoji: "🚙",
    what: "Road trips and tours",
    has: "Itinerary, shared expenses with settle-up, packing list, trip playlist",
  },
  seminar: {
    emoji: "🎤",
    what: "Seminars and conferences",
    has: "Timed sessions, speaker badges, audience Q&A with upvotes, photos",
  },
  dawat: {
    emoji: "🍛",
    what: "Family dawats and get-togethers",
    has: "Who is bringing which dish, RSVPs, group chat, photo album",
  },
};

export default function CreateEventPage() {
  return (
    <div className="min-h-screen bg-white">
      <TruckBand />
      <header className="hero-art px-4 py-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest opacity-95">Mehfil · <span lang="ur">محفل</span></p>
        <h1 className="mt-1 text-4xl font-extrabold drop-shadow">Create an event</h1>
        <p className="mt-1 opacity-95">Pick the occasion. Mehfil sets up the colours, functions and tools to match.</p>
      </header>
      <Jhalar />

      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        <Link href="/" className="text-sm text-muted underline">
          ← Back
        </Link>

        <ActionForm action={createEventAction} submitLabel="Create event" className="mt-4">
          <fieldset>
            <legend className="text-lg font-bold">What kind of gathering?</legend>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {EVENT_TYPES.map((t, i) => {
                const theme = THEMES[t];
                const b = BLURB[t];
                return (
                  <label
                    key={t}
                    style={themeToCssVars(theme) as CSSProperties}
                    className="relative block cursor-pointer overflow-hidden rounded-[var(--radius)] border-4 border-[var(--border)] bg-white shadow-[4px_4px_0_var(--accent)] transition has-[:checked]:border-[var(--primary)] has-[:checked]:shadow-[6px_6px_0_var(--primary)] has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--accent)]"
                  >
                    <input type="radio" name="type" value={t} defaultChecked={i === 0} className="peer sr-only" />
                    <div className="hero-art flex items-center gap-2 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xl font-extrabold leading-tight">
                          {b.emoji} {theme.label} <span lang="ur" className="text-base">{theme.labelUrdu}</span>
                        </p>
                        <p className="text-xs opacity-95">{b.what}</p>
                      </div>
                      <HeroArt type={t} className="h-16 w-24 shrink-0" />
                    </div>
                    <div className="truck-band" aria-hidden="true" />
                    <p className="p-3 text-sm text-foreground">{b.has}</p>
                    <span className="absolute right-2 top-2 hidden size-6 place-items-center rounded-full bg-white text-sm font-bold text-[var(--primary)] shadow peer-checked:grid" aria-hidden="true">
                      ✓
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium sm:col-span-2">
              Event name
              <input name="name" required maxLength={80} placeholder="Ayesha weds Bilal" className={input} />
            </label>
            <label className="block text-sm font-medium">
              Your name (how guests will see you)
              <input name="ownerName" required maxLength={60} placeholder="Abbu" className={input} />
            </label>
            <label className="block text-sm font-medium">
              Date and time <span className="font-normal text-muted">(optional, Pakistan time)</span>
              <input name="startsAt" type="datetime-local" className={input} />
            </label>
            <label className="block text-sm font-medium sm:col-span-2">
              Location <span className="font-normal text-muted">(optional)</span>
              <input name="location" maxLength={120} placeholder="Lahore, Pearl Continental" className={input} />
            </label>
          </div>
        </ActionForm>
      </main>
    </div>
  );
}
