import QRCode from "qrcode";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Avatar, RoleBadge } from "@/components/avatar";
import { EventFrame } from "@/components/event-frame";
import { RSVP_LABEL, toPkInput } from "@/lib/format";
import { inviteMessage, whatsappLink } from "@/lib/whatsapp";
import { listHostMembers } from "@/server/members";
import { loadHostPage } from "@/server/page-context";
import { getSiteUrl } from "@/server/session";
import { addGuestAction, revokeMemberAction, toggleJoinOpenAction } from "../../../actions";
import {
  deleteEventAction,
  restoreMemberAction,
  rotateLinkAction,
  updateEventAction,
  updateMemberAction,
} from "../../../extra-actions";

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
  // Non-hosts get the same response as a missing page, so the host area is not discoverable.
  const ctx = await loadHostPage(slug);
  const { event, viewer } = ctx;

  const [members, siteUrl] = await Promise.all([listHostMembers(event.id), getSiteUrl()]);
  const eventUrl = `${siteUrl}/e/${slug}`;
  const qr = await QRCode.toDataURL(eventUrl, { width: 240, margin: 1, errorCorrectionLevel: "M" });
  const active = members.filter((m) => !m.revokedAt);
  const coming = active.filter((m) => m.rsvp === "yes").length;

  return (
    <EventFrame ctx={ctx} active="guests" title="Guests" urdu="مہمان" subtitle={`${active.length} people · ${coming} coming`}>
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
                    <span className="text-xs text-muted">{m.leftAt ? "Left the mehfil" : revoked ? "Link revoked" : RSVP_LABEL[m.rsvp]}</span>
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
                      <form action={rotateLinkAction.bind(null, slug)}>
                        <input type="hidden" name="memberId" value={m.id} />
                        <button type="submit" title="Replace this link; the old one stops working" className="rounded-full border border-border px-3 py-1 text-xs">
                          New link
                        </button>
                      </form>
                    </div>
                  ) : null}
                  {revoked && m.role !== "owner" ? (
                    <form action={restoreMemberAction.bind(null, slug)} className="mt-2">
                      <input type="hidden" name="memberId" value={m.id} />
                      <button type="submit" className="rounded-full border border-border px-3 py-1 text-xs">
                        {m.leftAt ? "Let back in" : "Restore access"}
                      </button>
                    </form>
                  ) : null}
                  {m.role !== "owner" ? (
                    <details className="mt-2">
                      <summary className="text-xs font-semibold text-primary">Edit {m.displayName}</summary>
                      <ActionForm action={updateMemberAction.bind(null, slug)} submitLabel="Save changes" className="mt-2">
                        <input type="hidden" name="memberId" value={m.id} />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <label className="text-xs font-medium">
                            Name
                            <input name="displayName" required maxLength={60} defaultValue={m.displayName} className={field} />
                          </label>
                          <label className="text-xs font-medium">
                            WhatsApp number
                            <input name="phone" inputMode="tel" maxLength={24} defaultValue={m.phone ?? ""} className={field} />
                          </label>
                          <label className="text-xs font-medium">
                            Role
                            <select name="role" defaultValue={m.role} className={field}>
                              <option value="guest">Guest</option>
                              <option value="cohost">Co-host</option>
                              <option value="photographer">Photographer</option>
                              <option value="speaker">Speaker</option>
                              <option value="volunteer">Volunteer</option>
                            </select>
                          </label>
                          {event.type === "shadi" ? (
                            <label className="text-xs font-medium">
                              Side
                              <select name="side" defaultValue={m.side ?? ""} className={field}>
                                <option value="">Not set</option>
                                <option value="bride">Bride side</option>
                                <option value="groom">Groom side</option>
                              </select>
                            </label>
                          ) : null}
                        </div>
                      </ActionForm>
                    </details>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="settings-h" className="rounded-[var(--radius)] border border-border bg-surface p-4">
          <h2 id="settings-h" className="font-semibold">
            Event details
          </h2>
          <ActionForm action={updateEventAction.bind(null, slug)} submitLabel="Save details" className="mt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">
                Event name
                <input name="name" required maxLength={80} defaultValue={event.name} className={field} />
              </label>
              <label className="text-sm font-medium">
                Date and time (Pakistan time)
                <input name="startsAt" type="datetime-local" defaultValue={toPkInput(event.startsAt)} className={field} />
              </label>
              <label className="text-sm font-medium">
                Location
                <input name="location" maxLength={120} defaultValue={event.location ?? ""} className={field} />
              </label>
            </div>
          </ActionForm>
        </section>

        {viewer.role === "owner" ? (
          <section aria-labelledby="danger-h" className="rounded-[var(--radius)] border-2 !border-red-300 bg-white p-4">
            <h2 id="danger-h" className="font-semibold text-red-800">
              Delete this event
            </h2>
            <p className="text-sm text-muted">
              This permanently removes every guest, photo, message and record. It cannot be undone. Type the event name
              to confirm.
            </p>
            <ActionForm action={deleteEventAction.bind(null, slug)} submitLabel="Delete forever" className="mt-3">
              <input name="confirm" required autoComplete="off" placeholder={event.name} aria-label="Type the event name to confirm" className={field} />
            </ActionForm>
          </section>
        ) : null}
    </EventFrame>
  );
}
