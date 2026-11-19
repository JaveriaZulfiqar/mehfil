import { Suspense, type CSSProperties } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { HeroArt, Jhalar, TruckBand } from "@/components/truck-art";
import { EVENT_TYPES, THEMES, themeToCssVars } from "@/themes";
import { ThemePreview } from "./theme-preview";

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: "camera", title: "Photos, full quality", text: "Everyone uploads straight from their phone camera. No WhatsApp squashing. Live slideshow for the screen." },
  { icon: "chat", title: "Chat without numbers", text: "Guests appear by the name the family uses, with a cartoon avatar. Phone numbers stay with the host." },
  { icon: "gift", title: "Neondra and hisaab", text: "Wedding gift ledger and budget, or trip expenses with who-pays-whom settle-up." },
  { icon: "music", title: "Shared playlist", text: "Paste a Spotify or YouTube link, everyone votes, the best songs rise." },
  { icon: "phone", title: "Installs like an app", text: "Open the QR, add to home screen. Works on any phone, nothing to download from a store." },
  { icon: "lock", title: "Private by default", text: "Personal magic links, host-only tools, revocable access. No accounts to make." },
];

/** Reads the query string, which is request-time data, so it lives inside its own Suspense boundary. */
async function DeletedNotice({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const sp = await searchParams;
  const deleted = typeof sp.deleted === "string" ? sp.deleted.slice(0, 80) : null;
  const left = typeof sp.left === "string" ? sp.left.slice(0, 80) : null;
  if (!deleted && !left) return null;
  return (
    <p role="status" className="mx-auto mt-4 max-w-md rounded-full bg-white px-4 py-2 text-sm font-semibold text-foreground">
      {deleted ? <>“{deleted}” was deleted.</> : <>You left “{left}”.</>}
    </p>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="backdrop-art min-h-screen">
      <TruckBand />
      <header className="hero-art px-4 pb-8 pt-10 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] opacity-95">
          Mehfil · <span lang="ur">محفل</span>
        </p>
        <h1 className="mx-auto mt-2 max-w-3xl text-5xl font-extrabold leading-tight drop-shadow sm:text-6xl">Ek QR, poori mehfil.</h1>
        <p className="mx-auto mt-3 max-w-2xl text-lg opacity-95">
          One home for any Pakistani gathering: shadi, safar, seminar or dawat. Photos from everyone, chat, schedule and hisaab, all
          painted in the colours of the occasion.
        </p>
        <Link
          href="/create"
          className="mt-6 inline-block rounded-full bg-white px-8 py-3 text-lg font-extrabold text-primary shadow-[4px_4px_0_var(--c2)] transition hover:-translate-y-0.5"
        >
          Create an event
        </Link>
        <Suspense>
          <DeletedNotice searchParams={searchParams} />
        </Suspense>
      </header>
      <Jhalar />

      <main className="mx-auto flex max-w-5xl flex-col gap-14 px-4 py-12">
        <section aria-labelledby="four-h">
          <h2 id="four-h" className="text-center text-3xl font-extrabold">
            Four kinds of mehfil, four looks
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {EVENT_TYPES.map((t) => {
              const theme = THEMES[t];
              return (
                <Link
                  key={t}
                  href="/create"
                  style={themeToCssVars(theme) as CSSProperties}
                  className="block overflow-hidden rounded-[var(--radius)] border-4 border-[var(--primary)] bg-white shadow-[4px_4px_0_var(--accent)] transition hover:-translate-y-1"
                >
                  <div className="hero-art px-3 pb-1 pt-3">
                    <p className="text-xl font-extrabold">
                      {theme.label} <span lang="ur">{theme.labelUrdu}</span>
                    </p>
                    <HeroArt type={t} className="mx-auto h-28 w-44" />
                  </div>
                  <div className="truck-band" aria-hidden="true" />
                  <p className="p-3 text-sm font-medium text-foreground">{theme.tagline}</p>
                </Link>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="try-h" className="flex flex-col items-center gap-4">
          <h2 id="try-h" className="text-3xl font-extrabold">
            See the chat in each theme
          </h2>
          <ThemePreview />
        </section>

        <section aria-labelledby="feat-h">
          <h2 id="feat-h" className="text-center text-3xl font-extrabold">
            Everything one mehfil needs
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="bg-surface border-border rounded-[var(--radius)] p-4">
                <span className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-[2px_2px_0_var(--accent)]">
                  <Icon name={f.icon} size={22} />
                </span>
                <h3 className="mt-1 text-lg font-bold">{f.title}</h3>
                <p className="text-sm text-muted">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <Jhalar className="rotate-180" />
      <footer className="hero-art px-4 py-6 text-center text-sm">
        <p className="font-semibold">Mehfil · محفل</p>
        <p className="opacity-95">Phone numbers are only used for invites and are never shown to other guests. Chat is not end-to-end encrypted.</p>
      </footer>
      <TruckBand />
    </div>
  );
}
