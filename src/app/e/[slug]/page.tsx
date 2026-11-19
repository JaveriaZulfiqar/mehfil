import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ActionForm } from "@/components/action-form";
import { Avatar, RoleBadge } from "@/components/avatar";
import { EventNav } from "@/components/event-nav";
import { Icon, type IconName } from "@/components/icons";
import { LeaveButton } from "@/components/leave-button";
import { Flower, HeroArt, Jhalar, TruckBand } from "@/components/truck-art";
import { ThemedShell } from "@/components/themed-shell";
import { AVATAR_PACKS } from "@/lib/avatar";
import { daysUntil, formatEventDate, RSVP_LABEL } from "@/lib/format";
import { formatPkr } from "@/lib/money";
import { hasUnreadChat } from "@/server/chat";
import { getEventBySlug, listSubEvents } from "@/server/events";
import { getHisaab } from "@/server/expenses";
import { getList, listKindFor } from "@/server/lists";
import { listPublicMembers } from "@/server/members";
import { listQuestions } from "@/server/questions";
import { getViewer, isHost } from "@/server/session";
import { isThemeKey, resolveTheme, type EventType } from "@/themes";
import { selfJoinAction, setRsvpAction } from "../../actions";
import { setAvatarAction } from "../../extra-actions";

// Request-time data (cookies, database) must be read inside <Suspense> with Cache Components.
export default function EventPage({ params }: PageProps<"/e/[slug]">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading mehfil…</p>}>
      <EventHome params={params} />
    </Suspense>
  );
}

function countdown(date: Date | null): string | null {
  if (!date) return null;
  const n = daysUntil(date);
  if (n > 1) return `${n} days to go`;
  if (n === 1) return "Tomorrow!";
  if (n === 0) return "Today!";
  return "Happened";
}

function Hero({
  type,
  theme,
  name,
  date,
  location,
}: {
  type: EventType;
  theme: ReturnType<typeof resolveTheme>;
  name: string;
  date: Date | null;
  location: string | null;
}) {
  const chip = countdown(date);
  return (
    <header>
      <TruckBand />
      <div className="hero-art px-4 pb-6 pt-8">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest opacity-95">
              {theme.label} · <span lang="ur">{theme.labelUrdu}</span>
            </p>
            <h1 dir="auto" className="mt-1 text-4xl font-extrabold leading-tight drop-shadow sm:text-5xl">
              {name}
            </h1>
            <p className="mt-1 opacity-95">{theme.tagline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              {chip ? <span className="rounded-full bg-white px-3 py-1 font-bold text-primary shadow">{chip}</span> : null}
              {date ? <span className="rounded-full bg-black/20 px-3 py-1">{formatEventDate(date)}</span> : null}
              {location ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-3 py-1">
                  <Icon name="pin" size={14} /> {location}
                </span>
              ) : null}
            </div>
          </div>
          <HeroArt type={type} className="hidden h-36 w-56 shrink-0 sm:block" />
        </div>
      </div>
      <Jhalar />
    </header>
  );
}

function Tile({ href, icon, label, hint }: { href: string; icon: IconName; label: string; hint?: string }) {
  return (
    <Link
      href={href}
      className="bg-surface border-border flex flex-col items-center gap-1 rounded-[var(--radius)] p-3 text-center transition hover:-translate-y-0.5"
    >
      <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-[2px_2px_0_var(--accent)]">
        <Icon name={icon} size={24} />
      </span>
      <span className="text-sm font-bold">{label}</span>
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </Link>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-surface border-border rounded-[var(--radius)] p-4">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Flower size={22} /> {title}
      </h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

async function EventHome({ params }: { params: PageProps<"/e/[slug]">["params"] }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const theme = resolveTheme(event.type);
  const viewer = await getViewer(event);

  if (!viewer) {
    return (
      <ThemedShell theme={theme}>
        <Hero type={event.type} theme={theme} name={event.name} date={event.startsAt} location={event.location} />
        <main className="mx-auto max-w-md px-4 py-8">
          <section className="bg-surface border-border rounded-[var(--radius)] p-5">
            {event.joinOpen ? (
              <>
                <h2 className="text-xl font-bold">Join this mehfil</h2>
                <p className="text-sm text-muted">Pick the name you want others to see. Your phone number is never asked or shown.</p>
                <ActionForm action={selfJoinAction.bind(null, slug)} submitLabel="Join" className="mt-3">
                  <input
                    name="displayName"
                    required
                    maxLength={60}
                    placeholder="e.g. Khala Rubina"
                    aria-label="Your name"
                    className="w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
                  />
                </ActionForm>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold">Invite only</h2>
                <p className="text-sm text-muted">This event is private. Open the personal invite link the host sent you.</p>
              </>
            )}
          </section>
        </main>
      </ThemedShell>
    );
  }

  const host = isHost(viewer);
  const [subEvents, members, unreadChat] = await Promise.all([
    listSubEvents(event.id),
    listPublicMembers(event.id),
    hasUnreadChat(event, viewer),
  ]);
  const coming = members.filter((m) => m.rsvp === "yes").length;

  // Type-specific widget data.
  const kind = listKindFor(event.type);
  const [hisaab, list, questions] = await Promise.all([
    event.type === "trip" ? getHisaab(event, viewer) : null,
    event.type === "trip" || event.type === "dawat" ? getList(event, viewer) : null,
    event.type === "seminar" ? listQuestions(event, viewer) : null,
  ]);
  const myBalance = hisaab?.people.find((p) => p.id === viewer.id)?.balance ?? 0;
  const brideSide = members.filter((m) => m.side === "bride").length;
  const groomSide = members.filter((m) => m.side === "groom").length;
  const openQuestions = (questions ?? []).filter((q) => !q.answered).slice(0, 3);

  const tiles: { href: string; icon: IconName; label: string; hint?: string }[] = [
    { href: `/e/${slug}/photos`, icon: "camera", label: "Photos" },
    { href: `/e/${slug}/chat`, icon: "chat", label: "Chat", hint: unreadChat ? "New messages" : undefined },
    { href: `/e/${slug}/programme`, icon: "calendar", label: "Programme", hint: subEvents.length ? `${subEvents.length} items` : undefined },
    { href: `/e/${slug}/playlist`, icon: "music", label: "Playlist" },
  ];
  if (event.type === "trip") tiles.push({ href: `/e/${slug}/expenses`, icon: "receipt", label: "Hisaab" }, { href: `/e/${slug}/lists`, icon: "backpack", label: "Packing" });
  if (event.type === "dawat") tiles.push({ href: `/e/${slug}/lists`, icon: "food", label: "Menu" });
  if (event.type === "seminar") tiles.push({ href: `/e/${slug}/questions`, icon: "help", label: "Q&A" });
  if (event.type === "shadi" && host) tiles.push({ href: `/e/${slug}/gifts`, icon: "gift", label: "Neondra" }, { href: `/e/${slug}/budget`, icon: "wallet", label: "Budget" });
  if (host) tiles.push({ href: `/e/${slug}/host`, icon: "users", label: "Guests" });

  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host={host} owner={viewer.role === "owner"} eventName={event.name} active="home" unreadChat={unreadChat} />
      <Hero type={event.type} theme={theme} name={event.name} date={event.startsAt} location={event.location} />

      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-32 pt-6">
        <section aria-label="Shortcuts" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map((t) => (
            <Tile key={t.href} {...t} />
          ))}
        </section>

        {/* ---- the widget that makes this event type feel like itself ---- */}
        {event.type === "shadi" && subEvents.length > 0 ? (
          <Card title="The functions">
            <ul className="space-y-2">
              {subEvents.map((s) => {
                const t = s.themeKey && isThemeKey(s.themeKey) ? resolveTheme(event.type, s.themeKey) : theme;
                return (
                  <li key={s.id} className="flex items-center gap-3 rounded-[var(--radius)] border-2 px-3 py-2" style={{ borderColor: t.colors.primary }}>
                    <span aria-hidden="true" className="size-4 shrink-0 rounded-full" style={{ background: t.colors.primary }} />
                    <span dir="auto" className="min-w-0 flex-1 font-semibold">
                      {s.name}
                    </span>
                    {s.startsAt ? <span className="text-xs text-muted">{formatEventDate(s.startsAt)}</span> : null}
                  </li>
                );
              })}
            </ul>
            {brideSide + groomSide > 0 ? (
              <p className="mt-3 text-sm text-muted">
                Bride side <strong className="text-foreground">{brideSide}</strong> · Groom side <strong className="text-foreground">{groomSide}</strong>
              </p>
            ) : null}
          </Card>
        ) : null}

        {event.type === "trip" ? (
          <Card title="Trip at a glance">
            <p className="text-sm">
              Spent so far <strong>{formatPkr(hisaab?.totalPkr ?? 0)}</strong>.{" "}
              {myBalance === 0 ? "You are even." : myBalance > 0 ? <>The group owes you <strong>{formatPkr(myBalance)}</strong>.</> : <>You owe <strong>{formatPkr(-myBalance)}</strong>.</>}
            </p>
            <p className="mt-1 text-sm">
              Packing: <strong>{(list ?? []).filter((i) => i.done).length}</strong> of {(list ?? []).length} packed.
            </p>
            {subEvents.length > 0 ? (
              <ol className="mt-2 space-y-1 text-sm">
                {subEvents.slice(0, 4).map((s) => (
                  <li key={s.id} dir="auto" className="flex items-center gap-2">
                    <Icon name="road" size={16} className="shrink-0 text-primary" /> {s.name}
                    {s.startsAt ? <span className="text-muted"> · {formatEventDate(s.startsAt)}</span> : null}
                  </li>
                ))}
              </ol>
            ) : null}
          </Card>
        ) : null}

        {event.type === "seminar" ? (
          <Card title="Top questions">
            {openQuestions.length === 0 ? (
              <p className="text-sm text-muted">No open questions yet.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {openQuestions.map((q) => (
                  <li key={q.id} dir="auto">
                    ▲ {q.votes} · {q.body}
                  </li>
                ))}
              </ul>
            )}
            <Link href={`/e/${slug}/questions`} className="mt-2 inline-block text-sm font-semibold text-primary underline">
              Ask a question
            </Link>
          </Card>
        ) : null}

        {event.type === "dawat" ? (
          <Card title="What's on the menu">
            {(list ?? []).length === 0 ? (
              <p className="text-sm text-muted">No dishes yet. Add one so nobody doubles up.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {(list ?? []).slice(0, 6).map((i) => (
                  <li key={i.id} dir="auto" className="flex items-center gap-2">
                    <Icon name="food" size={16} className="shrink-0 text-primary" /> {i.title} <span className="text-muted">· {i.assigneeName ? (i.mine ? "you" : i.assigneeName) : "nobody yet"}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href={`/e/${slug}/lists`} className="mt-2 inline-block text-sm font-semibold text-primary underline">
              {kind === "dish" ? "Pick a dish" : "Open list"}
            </Link>
          </Card>
        ) : null}

        <section className="bg-surface border-border flex items-center gap-3 rounded-[var(--radius)] p-4">
          <Avatar spec={viewer.avatar} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-lg font-bold">
              <span dir="auto">{viewer.displayName}</span> <RoleBadge role={viewer.role} />
            </p>
            <p className="text-sm text-muted">You: {RSVP_LABEL[viewer.rsvp]}</p>
            <details className="mt-1">
              <summary className="text-sm font-semibold text-primary">Change my avatar</summary>
              <form action={setAvatarAction.bind(null, slug)} className="mt-2 flex flex-wrap gap-2">
                {(AVATAR_PACKS[viewer.avatar.pack] ?? []).map((e) => (
                  <button key={e} type="submit" name="emoji" value={e} aria-label={`Use ${e}`} className="grid size-10 place-items-center rounded-full border-2 border-border text-xl hover:border-primary">
                    {e}
                  </button>
                ))}
              </form>
            </details>
          </div>
        </section>

        <section aria-labelledby="rsvp-h" className="bg-surface border-border rounded-[var(--radius)] p-4">
          <h2 id="rsvp-h" className="text-lg font-bold">
            Will you come?
          </h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(["yes", "maybe", "no"] as const).map((value) => (
              <form key={value} action={setRsvpAction.bind(null, slug)}>
                <input type="hidden" name="rsvp" value={value} />
                <button
                  type="submit"
                  aria-pressed={viewer.rsvp === value}
                  className="w-full rounded-[var(--radius)] border-2 border-border px-2 py-2 text-sm font-semibold aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {value === "yes" ? "Yes, coming" : value === "maybe" ? "Maybe" : "Can't make it"}
                </button>
              </form>
            ))}
          </div>
        </section>

        <section aria-labelledby="people-h">
          <h2 id="people-h" className="text-lg font-bold">
            Who&apos;s here · {members.length} <span className="text-sm font-normal text-muted">({coming} coming)</span>
          </h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {members.map((m) => (
              <li key={m.id} className="bg-surface border-border flex items-center gap-3 rounded-[var(--radius)] px-3 py-2">
                <Avatar spec={m.avatar} size="sm" />
                <span dir="auto" className="min-w-0 flex-1 truncate">
                  {m.displayName}
                </span>
                <RoleBadge role={m.role} />
                <span className="text-xs text-muted">{RSVP_LABEL[m.rsvp]}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Leave" className="bg-surface border-border rounded-[var(--radius)] p-4">
          <LeaveButton slug={slug} eventName={event.name} owner={viewer.role === "owner"} />
        </section>
      </main>
    </ThemedShell>
  );
}
