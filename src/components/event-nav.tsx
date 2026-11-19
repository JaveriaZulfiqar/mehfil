import Link from "next/link";
import type { EventType } from "@/themes";

export type NavKey = "home" | "photos" | "chat" | "playlist" | "programme" | "gifts" | "budget" | "expenses" | "guests";

interface Item {
  key: NavKey;
  label: string;
  href: (slug: string) => string;
  show: (ctx: { type: EventType; host: boolean }) => boolean;
}

const ITEMS: Item[] = [
  { key: "home", label: "🏠 Home", href: (s) => `/e/${s}`, show: () => true },
  { key: "photos", label: "📸 Photos", href: (s) => `/e/${s}/photos`, show: () => true },
  { key: "chat", label: "💬 Chat", href: (s) => `/e/${s}/chat`, show: () => true },
  { key: "playlist", label: "🎵 Playlist", href: (s) => `/e/${s}/playlist`, show: () => true },
  { key: "programme", label: "🗓️ Programme", href: (s) => `/e/${s}/programme`, show: () => true },
  { key: "expenses", label: "🧾 Hisaab", href: (s) => `/e/${s}/expenses`, show: ({ type }) => type === "trip" },
  { key: "gifts", label: "🎁 Neondra", href: (s) => `/e/${s}/gifts`, show: ({ type, host }) => type === "shadi" && host },
  { key: "budget", label: "💰 Budget", href: (s) => `/e/${s}/budget`, show: ({ type, host }) => type === "shadi" && host },
  { key: "guests", label: "👥 Guests", href: (s) => `/e/${s}/host`, show: ({ host }) => host },
];

/** Scrollable tab bar shown on every member page. Items depend on the event type and the viewer's role. */
export function EventNav({
  slug,
  type,
  host,
  active,
}: {
  slug: string;
  type: EventType;
  host: boolean;
  active: NavKey;
}) {
  return (
    <nav aria-label="Event sections" className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur">
      <ul className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-2 py-2">
        {ITEMS.filter((i) => i.show({ type, host })).map((i) => (
          <li key={i.key} className="shrink-0">
            <Link
              href={i.href(slug)}
              aria-current={i.key === active ? "page" : undefined}
              className="block rounded-full px-3 py-1.5 text-sm font-medium aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
            >
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
