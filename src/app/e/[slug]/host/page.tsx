import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Avatar, RoleBadge } from "@/components/avatar";
import { EventNav } from "@/components/event-nav";
import { ThemedShell } from "@/components/themed-shell";
import { RSVP_LABEL } from "@/lib/format";
import { inviteMessage, whatsappLink } from "@/lib/whatsapp";
import { getEventBySlug } from "@/server/events";
import { listHostMembers } from "@/server/members";
import { getSiteUrl, getViewer, isHost } from "@/server/session";
import { resolveTheme } from "@/themes";
import { addGuestAction, revokeMemberAction, toggleJoinOpenAction } from "../../../actions";

export default function HostPage({ params }: PageProps<"/e/[slug]/host">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading…</p>}>
      <HostDashboard params={params} />
    </Suspense>
  );
}

const field =
  "mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-foreground outline-none focus:ring-2 focus:ring-primary";

async function HostDashboard({ params }: { params: PageProps<"/e/[slug]/host">["params"] }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const theme = resolveTheme(event.type);
  const viewer = await getViewer(event);

  // Non-hosts get the same response as a missing page, so the host area is not discoverable.
  if (!isHost(viewer)) notFound();

  const [members, siteUrl] = await Promise.all([listHostMembers(event.id), getSiteUrl()]);
  const eventUrl = `${siteUrl}/e/${slug}`;
  const qr = await QRCode.toDataURL(eventUrl, { width: 240, margin: 1, errorCorrectionLevel: "M" });
  const active = members.filter((m) => !m.revokedAt);
  const coming = active.filter((m) => m.rsvp === "yes").length;

  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host active="guests" />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <div>
          <Link href={`/e/${slug}`} className="text-sm text-muted underline">
            ← {event.name}
          </Link>
          <h1 className="mt-1 font-[family-name:var(--font-heading)] text-3xl font-bold">Guests</h1>
          <p className="text-muted">
            {active.length} people · {coming} coming
          </p>
        </div>

        <section className="grid gap-4 rounded-[var(--radius)] border border-border bg-surface p-4 sm:grid-cols-[auto_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL, nothing to optimise */}
          <img src={qr} alt={`QR code that opens ${event.name}`} width={160} height={160} className="rounded-lg" />
          <div className="min-w-0">
            <h2 className="font-semibold">Event link and QR</h2>
            <p className="text-sm text-muted">
              Print the QR or share the link. {event.joinOpen ? "Anyone with it can join by typing a name." : "Invite-only: only people with a personal link can enter."}
            </p>
            <input
              readOnly
              value={eventUrl}
              aria-label="Event link"
              className="mt-2 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <a
                href={whatsappLink(`${event.name}: join here ${eventUrl}`)}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
              >
                Share on WhatsApp
              </a>
              <form action={toggleJoinOpenAction.bind(null, slug)}>
                <button type="submit" className="rounded-full border border-border px-4 py-2 text-sm font-medium">
                  {event.joinOpen ? "Make invite-only" : "Allow open join"}
                </button>
              </form>
            </div>
          </div>
        </section>

        <section className="rounded-[var(--radius)] border border-border bg-surface p-4">
          <h2 className="font-semibold">Add a guest</h2>
          <p className="text-sm text-muted">
            Use the name the family uses. The phone number is optional, only you can see it, and it is used just to
            open WhatsApp for the invite.
          </p>
          <ActionForm action={addGuestAction.bind(null, slug)} submitLabel="Add guest" resetOnSuccess className="mt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Name
                <input name="displayName" required maxLength={60} placeholder="Phuppo Nasreen" className={field} />
              </label>
              <label className="text-sm font-medium">
                WhatsApp number
                <input name="phone" inputMode="tel" maxLength={24} placeholder="0300 1234567" className={field} />
              </label>
              <label className="text-sm font-medium">
                Role
                <select name="role" defaultValue="guest" className={field}>
                  <option value="guest">Guest</option>
                  <option value="cohost">Co-host</option>
                  <option value="photographer">Photographer</option>
                  <option value="speaker">Speaker</option>
                  <option value="volunteer">Volunteer</option>
                </select>
              </label>
              {event.type === "shadi" ? (
                <label className="text-sm font-medium">
                  Side
                  <select name="side" defaultValue="" className={field}>
                    <option value="">Not set</option>
                    <option value="bride">Bride side</option>
                    <option value="groom">Groom side</option>
                  </select>
                </label>
              ) : null}
            </div>
          </ActionForm>
        </section>

        <section aria-labelledby="list-h">
          <h2 id="list-h" className="font-semibold">
            Everyone
          </h2>
          <ul className="mt-2 space-y-2">
            {members.map((m) => {
              const link = `${siteUrl}/j/${m.inviteToken}`;
              const revoked = Boolean(m.revokedAt);
              return (
                <li
                  key={m.id}
                  className={`rounded-[var(--radius)] border border-border bg-surface p-3 ${revoked ? "opacity-50" : ""}`}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar spec={m.avatar} size="sm" />
                    <span className="min-w-0 flex-1 truncate font-medium">{m.displayName}</span>
                    <RoleBadge role={m.role} />
                    {m.side ? (
                      <span className="text-xs text-muted">{m.side === "bride" ? "Bride side" : "Groom side"}</span>
                    ) : null}
                    <span className="text-xs text-muted">{revoked ? "Link revoked" : RSVP_LABEL[m.rsvp]}</span>
                  </div>
                  {!revoked && m.role !== "owner" ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <input
                        readOnly
                        value={link}
                        aria-label={`Personal link for ${m.displayName}`}
                        className="min-w-0 flex-1 rounded-[var(--radius)] border border-border bg-background px-2 py-1 text-xs"
                      />
                      <a
                        href={whatsappLink(
                          inviteMessage({ guestName: m.displayName, eventName: event.name, link }),
                          m.phone,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
                      >
                        Invite on WhatsApp
                      </a>
                      <form action={revokeMemberAction.bind(null, slug)}>
                        <input type="hidden" name="memberId" value={m.id} />
                        <button type="submit" className="rounded-full border border-border px-3 py-1 text-xs">
                          Revoke
                        </button>
                      </form>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </ThemedShell>
  );
}
