import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { EventFrame } from "@/components/event-frame";
import { canEditList, getList, listKindFor } from "@/server/lists";
import { loadMemberPage } from "@/server/page-context";
import { addListItemAction, claimItemAction, deleteItemAction, doneItemAction } from "../../../extra-actions";

export default function ListsPage(props: PageProps<"/e/[slug]/lists">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading…</p>}>
      <Lists {...props} />
    </Suspense>
  );
}

const COPY = {
  packing: {
    title: "Packing list",
    urdu: "سامان",
    subtitle: "Everyone adds what is needed. Tap “I'll bring it” so nothing is packed twice.",
    placeholder: "Power bank, tent, first-aid kit…",
    add: "Add item",
    empty: "Nothing on the list yet. Add the first item.",
    claim: "I'll bring it",
    release: "Not me after all",
  },
  dish: {
    title: "Menu",
    urdu: "دعوت کا مینو",
    subtitle: "Who is bringing what. Pick a dish so we do not end up with five biryanis.",
    placeholder: "Biryani, kheer, naan…",
    add: "Add a dish",
    empty: "No dishes yet. Add the first one!",
    claim: "I'll bring it",
    release: "Not me after all",
  },
  todo: {
    title: "To-do",
    urdu: "کام",
    subtitle: "Things the hosts still need to sort out.",
    placeholder: "Confirm the caterer…",
    add: "Add task",
    empty: "Nothing to do. Enjoy!",
    claim: "I'll do it",
    release: "Let go",
  },
} as const;

async function Lists({ params }: PageProps<"/e/[slug]/lists">) {
  const { slug } = await params;
  const ctx = await loadMemberPage(slug);
  const { event, viewer } = ctx;
  const kind = listKindFor(event.type);
  // The to-do list (weddings, seminars) is the hosts' private working list.
  if (kind === "todo" && !ctx.isHost) notFound();
  const copy = COPY[kind];
  const editable = canEditList(event, viewer);
  const items = await getList(event, viewer);
  const done = items.filter((i) => i.done).length;
  const claimed = items.filter((i) => i.assigneeId).length;

  return (
    <EventFrame ctx={ctx} active="lists" title={copy.title} urdu={copy.urdu} subtitle={copy.subtitle}>
      {items.length > 0 ? (
        <section aria-label="Progress" className="rounded-[var(--radius)] border-2 border-border p-3 text-sm">
          {kind === "dish" ? (
            <p>
              <strong>{claimed}</strong> of {items.length} dishes have someone bringing them.
            </p>
          ) : (
            <p>
              <strong>{done}</strong> of {items.length} done.
            </p>
          )}
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-border" aria-hidden="true">
            <div
              className="h-full"
              style={{
                width: `${Math.round(((kind === "dish" ? claimed : done) / items.length) * 100)}%`,
                background: "repeating-linear-gradient(90deg, var(--c1) 0 14px, var(--c2) 14px 28px, var(--c3) 28px 42px, var(--c4) 42px 56px)",
              }}
            />
          </div>
        </section>
      ) : null}

      {editable ? (
        <section className="rounded-[var(--radius)] border border-border bg-surface p-4">
          <ActionForm action={addListItemAction.bind(null, slug)} submitLabel={copy.add} resetOnSuccess>
            <label className="text-sm font-medium">
              {kind === "dish" ? "Dish" : "Item"}
              <input
                name="title"
                required
                maxLength={80}
                dir="auto"
                placeholder={copy.placeholder}
                className="mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </ActionForm>
        </section>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-[var(--radius)] border-2 border-dashed border-border p-6 text-center text-muted">{copy.empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-2 rounded-[var(--radius)] border border-border bg-surface p-3">
              {kind !== "dish" && editable ? (
                <form action={doneItemAction.bind(null, slug)}>
                  <input type="hidden" name="id" value={i.id} />
                  <button
                    type="submit"
                    aria-pressed={i.done}
                    aria-label={`${i.done ? "Untick" : "Tick"} ${i.title}`}
                    className="grid size-8 place-items-center rounded-full border-2 border-primary text-lg font-bold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {i.done ? "✓" : ""}
                  </button>
                </form>
              ) : null}
              <div className="min-w-0 flex-1">
                <p dir="auto" className={`font-medium ${i.done ? "text-muted line-through" : ""}`}>
                  {i.title}
                </p>
                <p className="text-xs text-muted">
                  {i.assigneeName ? <>Taken by <span dir="auto">{i.mine ? "you" : i.assigneeName}</span></> : "Nobody yet"}
                </p>
              </div>
              <form action={claimItemAction.bind(null, slug)}>
                <input type="hidden" name="id" value={i.id} />
                <button
                  type="submit"
                  disabled={Boolean(i.assigneeId) && !i.mine && !ctx.isHost}
                  className="rounded-full border-2 border-primary px-3 py-1 text-xs font-semibold text-primary disabled:opacity-40"
                >
                  {i.mine ? copy.release : i.assigneeId ? "Taken" : copy.claim}
                </button>
              </form>
              {i.canDelete ? (
                <form action={deleteItemAction.bind(null, slug)}>
                  <input type="hidden" name="id" value={i.id} />
                  <button type="submit" aria-label={`Remove ${i.title}`} className="rounded-full border border-border px-3 py-1 text-xs">
                    Remove
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </EventFrame>
  );
}
