"use client";

import { useState, type CSSProperties } from "react";
import { EVENT_TYPES, THEMES, themeToCssVars, type EventType } from "@/themes";

const SAMPLE: Record<EventType, { host: string; guest: string; line1: string; line2: string }> = {
  shadi: {
    host: "Phuppo Nasreen",
    guest: "Chachu Kamran",
    line1: "Barat 8 baje pohanchegi, sab log time par aajayein!",
    line2: "Photos upload kar di hain, album dekh lein",
  },
  trip: {
    host: "Captain Bilal",
    guest: "Sana (hisaab wali)",
    line1: "Naran ke liye 6 baje nikalna hai, jeep ready",
    line2: "Petrol ka hisaab split kar diya, 1,850 per head",
  },
  seminar: {
    host: "Organiser Hira",
    guest: "Speaker Dr. Asad",
    line1: "Session 2 shuru hone mein 10 minute, Hall B",
    line2: "Slides shared in the resources channel",
  },
  dawat: {
    host: "Ammi",
    guest: "Khala Rubina",
    line1: "Biryani tayyar hai, aajayein!",
    line2: "Chai ke saath meethay mein kheer hai",
  },
};

const EMOJI: Record<EventType, [string, string]> = {
  shadi: ["👰", "🤵"],
  trip: ["🧗", "🚙"],
  seminar: ["🎤", "🧑‍💻"],
  dawat: ["🍛", "☕"],
};

export function ThemePreview() {
  const [type, setType] = useState<EventType>("shadi");
  const theme = THEMES[type];
  const sample = SAMPLE[type];
  const [hostIcon, guestIcon] = EMOJI[type];

  return (
    <div className="w-full max-w-2xl">
      <div role="tablist" aria-label="Event type" className="flex flex-wrap justify-center gap-2">
        {EVENT_TYPES.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={t === type}
            onClick={() => setType(t)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
              t === type ? "bg-foreground text-background" : "bg-transparent hover:bg-black/5"
            }`}
          >
            {THEMES[t].label} <span lang="ur">{THEMES[t].labelUrdu}</span>
          </button>
        ))}
      </div>

      {/* Everything inside this box re-skins from the theme variables. */}
      <section
        aria-label={`${theme.label} preview`}
        style={themeToCssVars(theme) as CSSProperties}
        className="mt-5 overflow-hidden rounded-[var(--radius)] border-2 border-[var(--accent)] bg-[var(--background)] text-[var(--foreground)] shadow-xl"
      >
        <header
          className="px-5 py-4 text-[var(--primary-foreground)]"
          style={{
            background: `linear-gradient(135deg, var(--primary), var(--accent))`,
            fontFamily: "var(--font-heading)",
          }}
        >
          <p className="text-xs uppercase tracking-widest opacity-90">
            {theme.label} · <span lang="ur">{theme.labelUrdu}</span>
          </p>
          <h2 className="text-xl font-semibold">{theme.tagline}</h2>
        </header>

        <div className="space-y-3 p-5">
          <Message icon={hostIcon} name={sample.host} badge="Host" text={sample.line1} />
          <Message icon={guestIcon} name={sample.guest} text={sample.line2} />
        </div>
      </section>
    </div>
  );
}

function Message({
  icon,
  name,
  badge,
  text,
}: {
  icon: string;
  name: string;
  badge?: string;
  text: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 text-xl"
        style={{ borderColor: "var(--accent)", background: "var(--surface)" }}
      >
        {icon}
      </span>
      <div
        className="rounded-[var(--radius)] border px-4 py-2"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <p className="text-sm font-semibold">
          {name}
          {badge ? (
            <span
              className="ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
              style={{ background: "var(--accent)", color: "var(--foreground)" }}
            >
              {badge}
            </span>
          ) : null}
        </p>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          {text}
        </p>
      </div>
    </div>
  );
}
