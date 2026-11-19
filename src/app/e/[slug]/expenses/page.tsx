import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { EventNav } from "@/components/event-nav";
import { ThemedShell } from "@/components/themed-shell";
import { formatPkr } from "@/lib/money";
import { getHisaab } from "@/server/expenses";
import { loadMemberPage } from "@/server/page-context";
import { addExpenseAction, deleteExpenseAction } from "../../../plan-actions";

export default function ExpensesPage(props: PageProps<"/e/[slug]/expenses">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading hisaab…</p>}>
      <Expenses {...props} />
    </Suspense>
  );
}

const field =
  "mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-foreground outline-none focus:ring-2 focus:ring-primary";

async function Expenses({ params }: PageProps<"/e/[slug]/expenses">) {
  const { slug } = await params;
  const { event, theme, viewer, isHost } = await loadMemberPage(slug);
  if (event.type !== "trip") notFound();

  const hisaab = await getHisaab(event, viewer);
  const nameOf = new Map(hisaab.people.map((p) => [p.id, p.name]));
  // Guests record their own payments; hosts can record on behalf of anyone.
  const payers = isHost ? hisaab.people : hisaab.people.filter((p) => p.id === viewer.id);

  return (
    <ThemedShell theme={theme}>
      <EventNav slug={slug} type={event.type} host={isHost} active="expenses" />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <div>
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold">
            Hisaab <span lang="ur">حساب</span>
          </h1>
          <p className="text-muted">
            Who paid for what, and who should pay whom to be even. Total spent: <strong>{formatPkr(hisaab.totalPkr)}</strong>
          </p>
        </div>

        <section aria-labelledby="settle-h" className="rounded-[var(--radius)] border border-border bg-surface p-4">
          <h2 id="settle-h" className="font-semibold">
            Settle up
          </h2>
          {hisaab.transfers.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Everyone is even.</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {hisaab.transfers.map((t) => (
                <li key={`${t.from}-${t.to}`} className="text-sm">
                  <strong dir="auto">{nameOf.get(t.from) ?? "Someone"}</strong> pays <strong dir="auto">{nameOf.get(t.to) ?? "someone"}</strong>{" "}
                  <strong>{formatPkr(t.amountPkr)}</strong>
                </li>
              ))}
            </ul>
          )}
          <h3 className="mt-4 text-sm font-semibold">Balances</h3>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {hisaab.people.map((p) => (
              <li key={p.id} className="flex justify-between text-sm">
                <span dir="auto" className="truncate">
                  {p.name}
                </span>
                <span className={p.balance < 0 ? "font-medium text-red-700" : p.balance > 0 ? "font-medium text-green-800" : "text-muted"}>
                  {p.balance > 0 ? "gets back " : p.balance < 0 ? "owes " : "even "}
                  {p.balance === 0 ? "" : formatPkr(Math.abs(p.balance))}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[var(--radius)] border border-border bg-surface p-4">
          <h2 className="font-semibold">Add an expense</h2>
          <ActionForm action={addExpenseAction.bind(null, slug)} submitLabel="Add expense" resetOnSuccess className="mt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                What for
                <input name="description" required maxLength={80} placeholder="Petrol at Motorway" className={field} />
              </label>
              <label className="text-sm font-medium">
                Amount (Rs)
                <input name="amountPkr" required inputMode="numeric" placeholder="4500" className={field} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Paid by
                <select name="paidById" defaultValue={viewer.id} className={field}>
                  {payers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium">Shared between</legend>
                <div className="mt-1 grid gap-1 sm:grid-cols-2">
                  {hisaab.people.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="shareWith" value={p.id} defaultChecked className="size-4 accent-[var(--primary)]" />
                      <span dir="auto">{p.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </ActionForm>
        </section>

        <section aria-labelledby="list-h">
          <h2 id="list-h" className="font-semibold">
            Expenses · {hisaab.expenses.length}
          </h2>
          {hisaab.expenses.length === 0 ? <p className="mt-2 text-sm text-muted">Nothing recorded yet.</p> : null}
          <ul className="mt-2 space-y-2">
            {hisaab.expenses.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius)] border border-border bg-surface p-3">
                <div className="min-w-0 flex-1">
                  <p dir="auto" className="font-medium">
                    {e.description}
                  </p>
                  <p className="text-xs text-muted">
                    Paid by <span dir="auto">{e.paidByName}</span> · split {e.sharedBy} way{e.sharedBy === 1 ? "" : "s"}
                  </p>
                </div>
                <span className="font-semibold">{formatPkr(e.amountPkr)}</span>
                {e.canDelete ? (
                  <form action={deleteExpenseAction.bind(null, slug)}>
                    <input type="hidden" name="id" value={e.id} />
                    <button type="submit" aria-label={`Delete ${e.description}`} className="rounded-full border border-border px-3 py-1 text-xs">
                      Delete
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </ThemedShell>
  );
}
