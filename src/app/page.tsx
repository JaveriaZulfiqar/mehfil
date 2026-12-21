import { Suspense, type CSSProperties } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { HeroArt, Jhalar, TruckBand } from "@/components/truck-art";
import { QrMascot } from "@/components/mascot";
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
    <p role="status" className="mx-auto mt-4 max-w-md rounded-full border-[3px] border-foreground bg-white px-4 py-2 text-sm font-bold text-foreground shadow-[3px_3px_0_var(--foreground)]">
      {deleted ? <>“{deleted}” was deleted.</> : <>You left “{left}”.</>}
    </p>
  );
}

const STEPS = [
  { n: "1", title: "Create", text: "Pick shadi, safar, seminar or dawat. Name it, add the functions. Two minutes." },
  { n: "2", title: "Share the QR", text: "Print it or send it on WhatsApp. Every guest gets their own magic link. No sign-up." },
  { n: "3", title: "Everyone joins in", text: "Photos, chat, playlist, programme and hisaab, all in one themed place on their phone." },
];

const FLOATERS: { text: string; cls: string; tilt: string }[] = [
  { text: "No accounts", cls: "left-0 top-6", tilt: "-6deg" },
  { text: "Full-quality photos", cls: "right-0 top-24", tilt: "5deg" },
  { text: "Phone numbers stay private", cls: "bottom-6 left-2", tilt: "3deg" },
];

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="backdrop-art min-h-screen">
      <TruckBand />
      <header className="hero-art overflow-hidden px-4 pb-10 pt-8">
        <div className="mx-auto grid max-w-5xl items-center gap-6 md:grid-cols-[1.15fr_.85fr]">
          <div className="text-center md:text-left">
            <span className="sticker" style={{ ["--tilt" as string]: "-4deg" }}>
              Mehfil · <span lang="ur">محفل</span>
            </span>
            <h1 className="pop-title mt-4 text-5xl font-bold leading-[1.02] text-white sm:text-7xl">
              Ek QR,
              <br />
              poori <span className="text-[var(--c2)]">mehfil.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg font-medium md:text-xl">
              One home for any Pakistani gathering: shadi, safar, seminar or dawat. Photos from everyone, chat, schedule and hisaab,
              all painted in the colours of the occasion.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link
                href="/create"
                className="rounded-full border-[3px] border-foreground bg-white px-8 py-3 text-lg font-extrabold text-foreground shadow-[5px_5px_0_var(--foreground)] transition hover:-translate-y-0.5 hover:-rotate-1 hover:shadow-[7px_8px_0_var(--foreground)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--foreground)]"
              >
                Create an event
              </Link>
              <a
                href="#how"
                className="rounded-full border-[3px] border-foreground bg-[var(--c2)] px-6 py-3 text-lg font-extrabold text-foreground shadow-[5px_5px_0_var(--foreground)] transition hover:-translate-y-0.5 hover:rotate-1"
              >
                How it works
              </a>
            </div>
            <Suspense>
              <DeletedNotice searchParams={searchParams} />
            </Suspense>
          </div>
          <div className="relative mx-auto h-72 w-full max-w-sm sm:h-80" aria-hidden="true">
            <QrMascot className="animate-bob mx-auto h-full drop-shadow-[0_6px_0_rgba(0,0,0,.15)]" />
            {FLOATERS.map((f) => (
              <span key={f.text} className={`sticker absolute ${f.cls} bg-white text-sm`} style={{ ["--tilt" as string]: f.tilt }}>
                {f.text}
              </span>
            ))}
          </div>
        </div>
      </header>
      <Jhalar />

      <main className="mx-auto flex max-w-5xl flex-col gap-16 px-4 py-14">
        <section aria-labelledby="four-h">
          <h2 id="four-h" className="pop-title text-center text-4xl font-bold text-white">
            Pick your mehfil
          </h2>
          <p className="mt-1 text-center text-lg font-semibold">Four kinds of gathering, four colour worlds.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {EVENT_TYPES.map((t, i) => {
              const theme = THEMES[t];
              return (
                <Link
                  key={t}
                  href="/create"
                  style={{ ...(themeToCssVars(theme) as CSSProperties), rotate: i % 2 ? "1.2deg" : "-1.2deg" }}
                  className="block overflow-hidden rounded-[var(--radius)] border-[3px] border-[var(--foreground)] bg-white shadow-[6px_6px_0_var(--foreground)] transition hover:-translate-y-1.5 hover:rotate-0 hover:shadow-[9px_10px_0_var(--foreground)]"
                >
                  <div className="hero-art px-3 pb-1 pt-3">
                    <p className="text-2xl font-bold">
                      {theme.label} <span lang="ur">{theme.labelUrdu}</span>
                    </p>
                    <HeroArt type={t} className="mx-auto h-28 w-44" />
                  </div>
                  <div className="truck-band" aria-hidden="true" />
                  <p className="p-3 text-sm font-semibold text-foreground">{theme.tagline}</p>
                </Link>
              );
            })}
          </div>
        </section>

        <section id="how" aria-labelledby="how-h" className="scroll-mt-6">
          <h2 id="how-h" className="pop-title text-center text-4xl font-bold text-white">
            Three steps to a mehfil
          </h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li
                key={s.n}
                className="bg-surface border-border relative rounded-[var(--radius)] p-5 pt-8"
                style={{ rotate: ["-1deg", ".8deg", "-.6deg"][i] }}
              >
                <span
                  className="sticker absolute -left-3 -top-6 !flex size-12 items-center justify-center !rounded-full !p-0 text-2xl"
                  style={{ ["--tilt" as string]: "-8deg", background: `var(--c${i + 1})`, color: "#fff" }}
                >
                  {s.n}
                </span>
                <h3 className="text-2xl font-bold">{s.title}</h3>
                <p className="mt-1 text-sm font-medium text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="try-h" className="flex flex-col items-center gap-4">
          <h2 id="try-h" className="pop-title text-center text-4xl font-bold text-white">
            See the chat in each theme
          </h2>
          <ThemePreview />
        </section>

        <section aria-labelledby="feat-h">
          <h2 id="feat-h" className="pop-title text-center text-4xl font-bold text-white">
            Everything one mehfil needs
          </h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <li key={f.title} className="bg-surface border-border rounded-[var(--radius)] p-5" style={{ rotate: ["-.8deg", ".6deg", "-.4deg"][i % 3] }}>
                <span
                  className="grid size-12 place-items-center rounded-2xl border-[3px] border-foreground text-white shadow-[3px_3px_0_var(--foreground)]"
                  style={{ background: `var(--c${(i % 4) + 1})`, rotate: i % 2 ? "6deg" : "-6deg" }}
                >
                  <Icon name={f.icon} size={24} />
                </span>
                <h3 className="mt-3 text-xl font-bold">{f.title}</h3>
                <p className="mt-1 text-sm font-medium text-muted">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-surface border-border rounded-[var(--radius)] p-8 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">Ready to host?</h2>
          <p className="mt-1 font-medium text-muted">It takes two minutes and your guests never make an account.</p>
          <Link
            href="/create"
            className="bg-primary text-primary-foreground mt-5 inline-block rounded-full px-8 py-3 text-lg font-extrabold"
          >
            Create an event
          </Link>
        </section>
      </main>

      <Jhalar className="rotate-180" />
      <footer className="hero-art px-4 py-6 text-center text-sm">
        <p className="text-lg font-bold">Mehfil · محفل</p>
        <p className="font-medium opacity-95">Phone numbers are only used for invites and are never shown to other guests. Chat is not end-to-end encrypted.</p>
      </footer>
      <TruckBand />
    </div>
  );
}
