import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { EventNav } from "@/components/event-nav";
import { ThemedShell } from "@/components/themed-shell";
import { formatPkr, summarizeGifts } from "@/lib/money";
import { listGifts } from "@/server/ledger";
import { loadHostPage } from "@/server/page-context";
import { notFound } from "next/navigation";
import { addGiftAction, deleteGiftAction, toggleGiftReturnedAction } from "../../../plan-actions";

export default function GiftsPage(props: PageProps<"/e/[slug]/gifts">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading Neondra…</p>}>
      <Gifts {...props} />
    </Suspense>
  );
}

const field =
  "mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-foreground outline-none focus:ring-2 focus:ring-primary";

async function Gifts({ params }: PageProps<"/e/[slug]/gifts">) {
  const { slug } = await params;
  const { event, theme } = await loadHostPage(slug);
  if (event.type !== "shadi") notFound();

  const gifts = await listGifts(event.id);
  const summary = summarizeGifts(gifts);

  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host active="gifts" />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <div>
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold">
            Neondra <span lang="ur">نیوندرا</span>
          </h1>
          <p className="text-muted">
            The family&apos;s private record of who gave what, so it can be returned properly. Only hosts can see this page.
          </p>
        </div>

        <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Cash received" value={formatPkr(summary.cashReceived)} />
          <Stat label="Cash given" value={formatPkr(summary.cashGiven)} />
          <Stat label="Gift items" value={String(summary.itemsReceived)} />
          <Stat label="Still to return" value={String(summary.toReturn)} />
        </section>

        <section className="rounded-[var(--radius)] border border-border bg-surface p-4">
          <h2 className="font-semibold">Add an entry</h2>
          <ActionForm action={addGiftAction.bind(null, slug)} submitLabel="Add to Neondra" resetOnSuccess className="mt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Who
                <input name="personName" required maxLength={80} placeholder="Chacha Aslam" className={field} />
              </label>
              <label className="text-sm font-medium">
                Relation
                <input name="relation" maxLength={40} placeholder="Father's brother" className={field} />
              </label>
              <label className="text-sm font-medium">
                We
                <select name="direction" defaultValue="received" className={field}>
                  <option value="received">received</option>
                  <option value="given">gave</option>
                </select>
              </label>
              <label className="text-sm font-medium">
                Kind
                <select name="kind" defaultValue="cash" className={field}>
                  <option value="cash">Cash (salami)</option>
                  <option value="item">Item</option>
                </select>
              </label>
              <label className="text-sm font-medium">
                Amount (Rs), for cash
                <input name="amountPkr" inputMode="numeric" placeholder="5100" className={field} />
              </label>
              <label className="text-sm font-medium">
                Item, for a gift
                <input name="item" maxLength={120} placeholder="Gold set" className={field} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Note
                <input name="note" maxLength={200} className={field} />
              </label>
            </div>
          </ActionForm>
        </section>

        {summary.people.length > 0 ? (
          <section aria-labelledby="people-h">
            <h2 id="people-h" className="font-semibold">
              By person
            </h2>
            <p className="text-sm text-muted">Net is what they gave us minus what we gave them, cash only.</p>
            <ul className="mt-2 space-y-2">
              {summary.people.map((p) => (
                <li key={p.name} className="flex flex-wrap items-center gap-x-4 rounded-[var(--radius)] border border-border bg-surface px-3 py-2 text-sm">
                  <span dir="auto" className="min-w-0 flex-1 truncate font-medium">
                    {p.name}
                  </span>
                  <span>In {formatPkr(p.received)}</span>
                  <span>Out {formatPkr(p.given)}</span>
                  <span className="font-semibold">Net {formatPkr(p.net)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="log-h">
          <h2 id="log-h" className="font-semibold">
            All entries · {gifts.length}
          </h2>
          {gifts.length === 0 ? <p className="mt-2 text-sm text-muted">Nothing recorded yet.</p> : null}
          <ul className="mt-2 space-y-2">
            {gifts.map((g) => (
              <li key={g.id} className="rounded-[var(--radius)] border border-border bg-surface p-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span dir="auto" className="font-medium">
                    {g.personName}
                  </span>
                  {g.relation ? <span className="text-xs text-muted">{g.relation}</span> : null}
                  <span className="ml-auto text-sm">
                    {g.direction === "received" ? "Received" : "Gave"}{" "}
                    <strong>{g.kind === "cash" ? formatPkr(g.amountPkr ?? 0) : g.item}</strong>
                  </span>
                </div>
                {g.note ? (
                  <p dir="auto" className="mt-1 text-sm text-muted">
                    {g.note}
                  </p>
                ) : null}
                <div className="mt-2 flex gap-2">
                  {g.direction === "received" ? (
                    <form action={toggleGiftReturnedAction.bind(null, slug)}>
                      <input type="hidden" name="id" value={g.id} />
                      <button
                        type="submit"
                        aria-pressed={g.reciprocated}
                        className="rounded-full border border-border px-3 py-1 text-xs aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                      >
                        {g.reciprocated ? "Returned" : "Mark as returned"}
                      </button>
                    </form>
                  ) : null}
                  <form action={deleteGiftAction.bind(null, slug)}>
                    <input type="hidden" name="id" value={g.id} />
                    <button type="submit" aria-label={`Delete entry for ${g.personName}`} className="rounded-full border border-border px-3 py-1 text-xs">
                      Delete
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </ThemedShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius)] border border-border bg-surface p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
}
