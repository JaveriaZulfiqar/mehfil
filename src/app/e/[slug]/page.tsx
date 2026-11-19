import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Avatar, RoleBadge } from "@/components/avatar";
import { EventNav } from "@/components/event-nav";
import { ThemedShell } from "@/components/themed-shell";
import { formatEventDate, RSVP_LABEL } from "@/lib/format";
import { getEventBySlug, listSubEvents } from "@/server/events";
import { listPublicMembers } from "@/server/members";
import { getViewer, isHost } from "@/server/session";
import { resolveTheme, THEMES } from "@/themes";
import { selfJoinAction, setRsvpAction } from "../../actions";

// Request-time data (cookies, database) must be read inside <Suspense> with Cache Components.
export default function EventPage({ params }: PageProps<"/e/[slug]">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading mehfil…</p>}>
      <EventHome params={params} />
    </Suspense>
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
        <main className="mx-auto max-w-md px-4 py-12 text-center">
          <p className="text-sm uppercase tracking-widest text-muted">
            {theme.label} · <span lang="ur">{theme.labelUrdu}</span>
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-heading)] text-3xl font-bold">{event.name}</h1>
          <p className="mt-1 text-muted">{theme.tagline}</p>
          {event.startsAt ? <p className="mt-3 text-sm">{formatEventDate(event.startsAt)}</p> : null}
          {event.location ? <p className="text-sm text-muted">{event.location}</p> : null}

          <section className="mt-8 rounded-[var(--radius)] border border-border bg-surface p-5 text-left shadow-sm">
            {event.joinOpen ? (
              <>
                <h2 className="font-semibold">Join this mehfil</h2>
                <p className="text-sm text-muted">
                  Pick the name you want others to see. Your phone number is never asked or shown.
                </p>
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
                <h2 className="font-semibold">Invite only</h2>
                <p className="text-sm text-muted">
                  This event is private. Open the personal invite link the host sent you.
                </p>
              </>
            )}
          </section>
        </main>
      </ThemedShell>
    );
  }

  const [subEvents, members] = await Promise.all([listSubEvents(event.id), listPublicMembers(event.id)]);
  const coming = members.filter((m) => m.rsvp === "yes").length;

  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host={isHost(viewer)} active="home" />
      <header
        className="px-4 py-8 text-primary-foreground"
        style={{ background: "linear-gradient(135deg, var(--primary), var(--accent))" }}
      >
        <div className="mx-auto max-w-2xl">
          <p className="text-xs uppercase tracking-widest opacity-90">
            {theme.label} · <span lang="ur">{theme.labelUrdu}</span>
          </p>
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold">{event.name}</h1>
          <p className="opacity-95">{theme.tagline}</p>
          {event.startsAt ? <p className="mt-2 text-sm">{formatEventDate(event.startsAt)}</p> : null}
          {event.location ? <p className="text-sm opacity-90">{event.location}</p> : null}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <section className="flex items-center gap-3 rounded-[var(--radius)] border border-border bg-surface p-4">
          <Avatar spec={viewer.avatar} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {viewer.displayName} <RoleBadge role={viewer.role} />
            </p>
            <p className="text-sm text-muted">You: {RSVP_LABEL[viewer.rsvp]}</p>
          </div>
          {isHost(viewer) ? (
            <Link
              href={`/e/${slug}/host`}
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Manage guests
            </Link>
          ) : null}
        </section>

        <section aria-labelledby="rsvp-h" className="rounded-[var(--radius)] border border-border bg-surface p-4">
          <h2 id="rsvp-h" className="font-semibold">
            Will you come?
          </h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(["yes", "maybe", "no"] as const).map((value) => (
              <form key={value} action={setRsvpAction.bind(null, slug)}>
                <input type="hidden" name="rsvp" value={value} />
                <button
                  type="submit"
                  aria-pressed={viewer.rsvp === value}
                  className="w-full rounded-[var(--radius)] border border-border px-2 py-2 text-sm font-medium aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {value === "yes" ? "Yes, coming" : value === "maybe" ? "Maybe" : "Can't make it"}
                </button>
              </form>
            ))}
          </div>
        </section>

        {subEvents.length > 0 ? (
          <section aria-labelledby="sub-h">
            <h2 id="sub-h" className="font-semibold">
              <Link href={`/e/${slug}/programme`} className="underline-offset-2 hover:underline">
                Programme →
              </Link>
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {subEvents.map((s) => {
                const t = s.themeKey && s.themeKey in THEMES ? resolveTheme(event.type, s.themeKey) : theme;
                return (
                  <li
                    key={s.id}
                    className="rounded-full border-2 px-3 py-1 text-sm font-medium"
                    style={{ borderColor: t.colors.primary, background: t.colors.background, color: t.colors.foreground }}
                  >
                    {s.name}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="people-h">
          <h2 id="people-h" className="font-semibold">
            Who&apos;s here · {members.length} <span className="font-normal text-muted">({coming} coming)</span>
          </h2>
          <ul className="mt-2 space-y-2">
            {members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-[var(--radius)] border border-border bg-surface px-3 py-2">
                <Avatar spec={m.avatar} size="sm" />
                <span className="min-w-0 flex-1 truncate">{m.displayName}</span>
                <RoleBadge role={m.role} />
                <span className="text-xs text-muted">{RSVP_LABEL[m.rsvp]}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </ThemedShell>
  );
}
