import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { EventNav } from "@/components/event-nav";
import { ThemedShell } from "@/components/themed-shell";
import { formatEventDate } from "@/lib/format";
import { listSubEvents } from "@/server/events";
import { loadMemberPage } from "@/server/page-context";
import { isThemeKey, resolveTheme } from "@/themes";
import { addSubEventAction, removeSubEventAction } from "../../../plan-actions";

export default function ProgrammePage(props: PageProps<"/e/[slug]/programme">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading programme…</p>}>
      <Programme {...props} />
    </Suspense>
  );
}

const field =
  "mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-foreground outline-none focus:ring-2 focus:ring-primary";

const WHAT: Record<string, { noun: string; example: string }> = {
  shadi: { noun: "function", example: "Mehndi" },
  trip: { noun: "stop", example: "Day 1: Lahore to Naran" },
  seminar: { noun: "session", example: "Keynote" },
  dawat: { noun: "item", example: "Dinner served" },
};

async function Programme({ params }: PageProps<"/e/[slug]/programme">) {
  const { slug } = await params;
  const { event, theme, isHost } = await loadMemberPage(slug);
  const items = await listSubEvents(event.id);
  const what = WHAT[event.type] ?? WHAT.dawat;

  // Per-function colour overrides (mehndi, barat, walima) exist for weddings only.
  const canPickColours = event.type === "shadi";

  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host={isHost} active="programme" />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold">Programme</h1>

        {items.length === 0 ? (
          <p className="rounded-[var(--radius)] border border-dashed border-border p-6 text-center text-muted">
            Nothing scheduled yet.{isHost ? ` Add the first ${what.noun} below.` : " The host will add it soon."}
          </p>
        ) : (
          <ol className="space-y-3">
            {items.map((s) => {
              const t = s.themeKey && isThemeKey(s.themeKey) ? resolveTheme(event.type, s.themeKey) : theme;
              return (
                <li
                  key={s.id}
                  className="rounded-[var(--radius)] border-2 p-4"
                  style={{ borderColor: t.colors.primary, background: t.colors.background, color: t.colors.foreground }}
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 dir="auto" className="font-[family-name:var(--font-heading)] text-xl font-bold">
                        {s.name}
                      </h2>
                      {s.startsAt ? (
                        <p className="text-sm">
                          {formatEventDate(s.startsAt)}
                          {s.endsAt ? ` – ${formatEventDate(s.endsAt)}` : ""}
                        </p>
                      ) : null}
                      {s.description ? (
                        <p dir="auto" className="mt-1 text-sm opacity-90">
                          {s.description}
                        </p>
                      ) : null}
                    </div>
                    {isHost ? (
                      <form action={removeSubEventAction.bind(null, slug)}>
                        <input type="hidden" name="id" value={s.id} />
                        <button
                          type="submit"
                          aria-label={`Remove ${s.name}`}
                          className="rounded-full border border-current px-3 py-1 text-xs"
                        >
                          Remove
                        </button>
                      </form>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {isHost ? (
          <section className="rounded-[var(--radius)] border border-border bg-surface p-4">
            <h2 className="font-semibold">Add a {what.noun}</h2>
            <ActionForm action={addSubEventAction.bind(null, slug)} submitLabel={`Add ${what.noun}`} resetOnSuccess className="mt-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium sm:col-span-2">
                  Name
                  <input name="name" required maxLength={60} placeholder={what.example} className={field} />
                </label>
                <label className="text-sm font-medium">
                  Starts (Pakistan time)
                  <input type="datetime-local" name="startsAt" className={field} />
                </label>
                <label className="text-sm font-medium">
                  Ends
                  <input type="datetime-local" name="endsAt" className={field} />
                </label>
                <label className="text-sm font-medium sm:col-span-2">
                  Details
                  <input name="description" maxLength={300} placeholder="Venue, dress code, anything guests should know" className={field} />
                </label>
                {canPickColours ? (
                  <label className="text-sm font-medium sm:col-span-2">
                    Colours for this function
                    <select name="themeKey" defaultValue="" className={field}>
                      <option value="">Same as the event</option>
                      <option value="shadi-mehndi">Mehndi (green)</option>
                      <option value="shadi-barat">Barat (red and gold)</option>
                      <option value="shadi-walima">Walima (soft cream)</option>
                    </select>
                  </label>
                ) : null}
              </div>
            </ActionForm>
          </section>
        ) : null}
      </main>
    </ThemedShell>
  );
}
