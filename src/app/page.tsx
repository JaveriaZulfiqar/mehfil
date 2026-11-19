import Link from "next/link";
import { ThemePreview } from "./theme-preview";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center gap-10 px-4 py-14">
      <div className="max-w-2xl text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-muted">Mehfil · محفل</p>
        <h1 className="mt-2 font-[family-name:var(--font-heading)] text-4xl font-bold sm:text-5xl">
          Ek QR, poori mehfil.
        </h1>
        <p className="mt-4 text-lg text-muted">
          One home for any Pakistani gathering: shadi, trip, seminar or dawat. Full-quality photos
          from everyone, team chat without sharing phone numbers, the schedule, and the hisaab, all
          themed to the occasion.
        </p>
      </div>

      <Link
        href="/create"
        className="rounded-full bg-primary px-6 py-3 text-lg font-semibold text-primary-foreground shadow transition hover:opacity-90"
      >
        Create an event
      </Link>

      <ThemePreview />

      <p className="text-sm text-muted">Phase 2 of 6: events and guests. Photos and chat are next.</p>
    </main>
  );
}
