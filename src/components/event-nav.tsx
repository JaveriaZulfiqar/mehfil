import Link from "next/link";
import type { EventType } from "@/themes";
import { TruckBand } from "./truck-art";

export type NavKey =
  | "home"
  | "photos"
  | "chat"
  | "playlist"
  | "programme"
  | "gifts"
  | "budget"
  | "expenses"
  | "lists"
  | "questions"
  | "guests";

interface Item {
  key: NavKey;
  label: string;
  href: (slug: string) => string;
  show: (ctx: { type: EventType; host: boolean }) => boolean;
}

/** What the shared checklist is called for each event type. */
export const LIST_LABEL: Partial<Record<EventType, string>> = {
  trip: "🎒 Packing",
  dawat: "🍽️ Menu",
  shadi: "✅ To-do",
  seminar: "✅ Tasks",
};

const ITEMS: Item[] = [
  { key: "home", label: "🏠 Home", href: (s) => `/e/${s}`, show: () => true },
  { key: "photos", label: "📸 Photos", href: (s) => `/e/${s}/photos`, show: () => true },
  { key: "chat", label: "💬 Chat", href: (s) => `/e/${s}/chat`, show: () => true },
  { key: "programme", label: "🗓️ Programme", href: (s) => `/e/${s}/programme`, show: () => true },
  { key: "questions", label: "🙋 Q&A", href: (s) => `/e/${s}/questions`, show: ({ type }) => type === "seminar" },
  { key: "playlist", label: "🎵 Playlist", href: (s) => `/e/${s}/playlist`, show: () => true },
  { key: "expenses", label: "🧾 Hisaab", href: (s) => `/e/${s}/expenses`, show: ({ type }) => type === "trip" },
  { key: "lists", label: "", href: (s) => `/e/${s}/lists`, show: ({ type, host }) => (type === "shadi" || type === "seminar" ? host : true) },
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
  unreadChat = false,
}: {
  slug: string;
  type: EventType;
  host: boolean;
  active: NavKey;
  /** Show a dot on Chat when there are messages the viewer has not seen. */
  unreadChat?: boolean;
}) {
  return (
    <nav aria-label="Event sections" className="sticky top-0 z-20 bg-white/95 shadow-sm backdrop-blur">
      <TruckBand />
      <ul className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-2 py-2">
        {ITEMS.filter((i) => i.show({ type, host })).map((i) => {
          const label = i.key === "lists" ? (LIST_LABEL[type] ?? "✅ Lists") : i.label;
          return (
            <li key={i.key} className="shrink-0">
              <Link
                href={i.href(slug)}
                aria-current={i.key === active ? "page" : undefined}
                className="relative block rounded-full border-2 border-transparent px-3 py-1.5 text-sm font-semibold hover:border-primary/30 aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
              >
                {label}
                {i.key === "chat" && unreadChat && active !== "chat" ? (
                  <span aria-label="New messages" className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-white bg-[var(--c3)]" />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
