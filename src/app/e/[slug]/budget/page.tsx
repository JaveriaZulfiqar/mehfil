import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { EventNav } from "@/components/event-nav";
import { ThemedShell } from "@/components/themed-shell";
import { formatPkr, summarizeBudget } from "@/lib/money";
import { listBudget } from "@/server/ledger";
import { loadHostPage } from "@/server/page-context";
import { addBudgetItemAction, deleteBudgetItemAction, setBudgetActualAction, toggleBudgetPaidAction } from "../../../plan-actions";

export default function BudgetPage(props: PageProps<"/e/[slug]/budget">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading budget…</p>}>
      <Budget {...props} />
    </Suspense>
  );
}

const field =
  "mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-foreground outline-none focus:ring-2 focus:ring-primary";

const CATEGORIES = ["Venue", "Catering", "Decor", "Photography", "Clothes", "Jewellery", "Transport", "Other"];

async function Budget({ params }: PageProps<"/e/[slug]/budget">) {
  const { slug } = await params;
  const { event, theme } = await loadHostPage(slug);
  if (event.type !== "shadi") notFound();

  const items = await listBudget(event.id);
  const summary = summarizeBudget(items);

  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host active="budget" />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <div>
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold">Budget</h1>
          <p className="text-muted">Estimates against what was really paid. Only hosts can see this page.</p>
        </div>

        <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Estimated" value={formatPkr(summary.estimated)} />
          <Stat label="Expected total" value={formatPkr(summary.projected)} />
          <Stat label="Paid so far" value={formatPkr(summary.paid)} />
          <Stat label="Still to pay" value={formatPkr(summary.outstanding)} />
        </section>

        {summary.byCategory.length > 0 ? (
          <section aria-labelledby="cat-h">
            <h2 id="cat-h" className="font-semibold">
              By category
            </h2>
            <ul className="mt-2 space-y-2">
              {summary.byCategory.map((c) => {
                const pct = summary.projected > 0 ? Math.round((c.projected / summary.projected) * 100) : 0;
                return (
                  <li key={c.category} className="rounded-[var(--radius)] border border-border bg-surface px-3 py-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{c.category}</span>
                      <span>
                        {formatPkr(c.projected)} · {pct}%
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-border" aria-hidden="true">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <section className="rounded-[var(--radius)] border border-border bg-surface p-4">
          <h2 className="font-semibold">Add an expense</h2>
          <ActionForm action={addBudgetItemAction.bind(null, slug)} submitLabel="Add to budget" resetOnSuccess className="mt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Category
                <input name="category" required maxLength={40} list="budget-cats" defaultValue="Catering" className={field} />
                <datalist id="budget-cats">
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </label>
              <label className="text-sm font-medium">
                What
                <input name="label" required maxLength={80} placeholder="Barat dinner, 300 guests" className={field} />
              </label>
              <label className="text-sm font-medium">
                Estimate (Rs)
                <input name="estimatedPkr" required inputMode="numeric" placeholder="450000" className={field} />
              </label>
              <label className="text-sm font-medium">
                Actual (Rs), if known
                <input name="actualPkr" inputMode="numeric" className={field} />
              </label>
              <label className="text-sm font-medium">
                Vendor
                <input name="vendorName" maxLength={60} className={field} />
              </label>
              <label className="text-sm font-medium">
                Vendor phone
                <input name="vendorPhone" inputMode="tel" maxLength={24} className={field} />
              </label>
            </div>
          </ActionForm>
        </section>

        <section aria-labelledby="items-h">
          <h2 id="items-h" className="font-semibold">
            Items · {items.length}
          </h2>
          {items.length === 0 ? <p className="mt-2 text-sm text-muted">Nothing added yet.</p> : null}
          <ul className="mt-2 space-y-2">
            {items.map((i) => (
              <li key={i.id} className="rounded-[var(--radius)] border border-border bg-surface p-3">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-xs uppercase tracking-wide text-muted">{i.category}</span>
                  <span dir="auto" className="min-w-0 flex-1 font-medium">
                    {i.label}
                  </span>
                  <span className="text-sm">
                    {i.actualPkr !== null ? formatPkr(i.actualPkr) : `~${formatPkr(i.estimatedPkr)}`}
                  </span>
                </div>
                {i.vendorName || i.vendorPhone ? (
                  <p className="text-sm text-muted">
                    {i.vendorName}
                    {i.vendorName && i.vendorPhone ? " · " : ""}
                    {i.vendorPhone}
                  </p>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <form action={setBudgetActualAction.bind(null, slug)} className="flex items-center gap-1">
                    <input type="hidden" name="id" value={i.id} />
                    <input
                      name="actualPkr"
                      inputMode="numeric"
                      defaultValue={i.actualPkr ?? ""}
                      placeholder="Actual Rs"
                      aria-label={`Actual cost of ${i.label}`}
                      className="w-28 rounded-[var(--radius)] border border-border bg-background px-2 py-1 text-sm"
                    />
                    <button type="submit" className="rounded-full border border-border px-3 py-1 text-xs">
                      Save
                    </button>
                  </form>
                  <form action={toggleBudgetPaidAction.bind(null, slug)}>
                    <input type="hidden" name="id" value={i.id} />
                    <button
                      type="submit"
                      aria-pressed={i.paid}
                      className="rounded-full border border-border px-3 py-1 text-xs aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                    >
                      {i.paid ? "Paid" : "Mark as paid"}
                    </button>
                  </form>
                  <form action={deleteBudgetItemAction.bind(null, slug)}>
                    <input type="hidden" name="id" value={i.id} />
                    <button type="submit" aria-label={`Delete ${i.label}`} className="rounded-full border border-border px-3 py-1 text-xs">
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
