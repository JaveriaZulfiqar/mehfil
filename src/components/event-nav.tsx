"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { EventType } from "@/themes";
import { Icon, type IconName } from "./icons";
import { LeaveButton } from "./leave-button";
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
  icon: IconName;
  path: string;
  show: (ctx: { type: EventType; host: boolean }) => boolean;
}

/** What the shared checklist is called for each event type. */
export const LIST_LABEL: Partial<Record<EventType, string>> = {
  trip: "Packing",
  dawat: "Menu",
  shadi: "To-do",
  seminar: "Tasks",
};

const ITEMS: Item[] = [
  { key: "home", label: "Home", icon: "home", path: "", show: () => true },
  { key: "photos", label: "Photos", icon: "camera", path: "/photos", show: () => true },
  { key: "chat", label: "Chat", icon: "chat", path: "/chat", show: () => true },
  { key: "programme", label: "Programme", icon: "calendar", path: "/programme", show: () => true },
  { key: "questions", label: "Q&A", icon: "help", path: "/questions", show: ({ type }) => type === "seminar" },
  { key: "playlist", label: "Playlist", icon: "music", path: "/playlist", show: () => true },
  { key: "expenses", label: "Hisaab", icon: "receipt", path: "/expenses", show: ({ type }) => type === "trip" },
  { key: "lists", label: "Lists", icon: "list", path: "/lists", show: ({ type, host }) => (type === "shadi" || type === "seminar" ? host : true) },
  { key: "gifts", label: "Neondra", icon: "gift", path: "/gifts", show: ({ type, host }) => type === "shadi" && host },
  { key: "budget", label: "Budget", icon: "wallet", path: "/budget", show: ({ type, host }) => type === "shadi" && host },
  { key: "guests", label: "Guests", icon: "users", path: "/host", show: ({ host }) => host },
];

/** The fourth always-visible tab is the one this kind of event uses most. */
const FOURTH: Record<EventType, NavKey> = {
  shadi: "programme",
  trip: "expenses",
  seminar: "questions",
  dawat: "lists",
};

/**
 * Thumb-friendly bottom bar on every member page: Home, Photos, Chat, the event's main tool, and More
 * (everything else, plus Leave). Items depend on the event type and the viewer's role.
 */
export function EventNav({
  slug,
  type,
  host,
  owner = false,
  active,
  unreadChat = false,
  eventName = "this mehfil",
}: {
  slug: string;
  type: EventType;
  host: boolean;
  /** The person who created the event cannot leave it; they delete it from the Guests page. */
  owner?: boolean;
  active: NavKey;
  /** Show a dot on Chat when there are messages the viewer has not seen. */
  unreadChat?: boolean;
  eventName?: string;
}) {
  const pathname = usePathname();
  // The sheet is tied to the page it was opened on, so navigating closes it without an effect.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (value: boolean) => setOpenAt(value ? pathname : null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const visible = ITEMS.filter((i) => i.show({ type, host })).map((i) => ({
    ...i,
    label: i.key === "lists" ? (LIST_LABEL[type] ?? i.label) : i.label,
    href: `/e/${slug}${i.path}`,
  }));
  const fourthKey = FOURTH[type];
  const bar = visible.filter((i) => ["home", "photos", "chat", fourthKey].includes(i.key));
  const more = visible.filter((i) => !bar.includes(i));
  const moreActive = more.some((i) => i.key === active);

  // Close the sheet when the page changes, on Escape, and when tapping outside it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Node)) return;
      if (sheetRef.current?.contains(e.target)) return;
      if ((e.target as HTMLElement).closest?.("[data-more-toggle]")) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setOpen only wraps setOpenAt
  }, [open]);

  const tab =
    "relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold leading-tight text-primary-foreground/85 transition aria-[current=page]:bg-[var(--accent)] aria-[current=page]:text-[var(--foreground)] aria-expanded:bg-[var(--accent)] aria-expanded:text-[var(--foreground)]";

  return (
    <>
      {open ? (
        <div
          ref={sheetRef}
          id="more-sheet"
          role="dialog"
          aria-label="More sections"
          className="fixed inset-x-0 bottom-[4.6rem] z-40 mx-auto w-[calc(100%-1.5rem)] max-w-xl rounded-[var(--radius)] border-2 border-[var(--primary)] bg-surface p-3 text-foreground shadow-[4px_4px_0_var(--accent)] [padding-bottom:calc(0.75rem)]"
        >
          {more.length > 0 ? (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {more.map((i) => (
                <li key={i.key}>
                  <Link
                    href={i.href}
                    aria-current={i.key === active ? "page" : undefined}
                    className="flex flex-col items-center gap-1 rounded-2xl border-2 border-transparent bg-[color-mix(in_srgb,var(--accent)_16%,white)] px-2 py-3 text-xs font-bold hover:border-[var(--primary)] aria-[current=page]:border-[var(--primary)]"
                  >
                    <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Icon name={i.icon} size={18} />
                    </span>
                    {i.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}

          <div className={more.length > 0 ? "mt-3 border-t-2 border-dashed border-border pt-3" : ""}>
            <LeaveButton slug={slug} eventName={eventName} owner={owner} />
          </div>
        </div>
      ) : null}

      <nav
        aria-label="Event sections"
        className="fixed inset-x-0 bottom-0 z-30 bg-primary text-primary-foreground shadow-[0_-4px_18px_rgb(0_0_0/0.18)]"
      >
        <TruckBand />
        <ul className="mx-auto flex max-w-xl items-stretch gap-1 px-2 pt-1.5 [padding-bottom:max(0.5rem,env(safe-area-inset-bottom))]">
          {bar.map((i) => (
            <li key={i.key} className="flex min-w-0 flex-1">
              <Link href={i.href} aria-current={i.key === active ? "page" : undefined} className={tab}>
                <span className="relative">
                  <Icon name={i.icon} size={22} />
                  {i.key === "chat" && unreadChat && active !== "chat" ? (
                    <span
                      role="img"
                      aria-label="New messages"
                      className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-primary bg-[var(--c3)]"
                    />
                  ) : null}
                </span>
                <span className="truncate">{i.label}</span>
              </Link>
            </li>
          ))}
          <li className="flex min-w-0 flex-1">
            <button
              type="button"
              data-more-toggle
              aria-expanded={open}
              aria-controls="more-sheet"
              aria-current={moreActive ? "page" : undefined}
              onClick={() => setOpen(!open)}
              className={tab}
            >
              <Icon name="more" size={22} />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
