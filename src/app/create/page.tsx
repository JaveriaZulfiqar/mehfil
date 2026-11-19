import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { EVENT_TYPES, THEMES } from "@/themes";
import { createEventAction } from "../actions";

export const metadata: Metadata = { title: "Create an event · Mehfil" };

const input =
  "mt-1 w-full rounded-[var(--radius)] border border-border bg-surface px-3 py-2 text-foreground outline-none focus:ring-2 focus:ring-primary";

export default function CreateEventPage() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-10">
      <Link href="/" className="text-sm text-muted underline">
        ← Back
      </Link>
      <h1 className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-bold">Create an event</h1>
      <p className="mt-1 text-muted">Pick the occasion and Mehfil sets up the look, sub-events and guest tools for you.</p>

      <ActionForm action={createEventAction} submitLabel="Create event" className="mt-6">
        <fieldset>
          <legend className="text-sm font-medium">What kind of gathering?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {EVENT_TYPES.map((t, i) => (
              <label
                key={t}
                className="flex cursor-pointer items-center gap-2 rounded-[var(--radius)] border border-border bg-surface px-3 py-2 has-[:checked]:border-primary has-[:checked]:ring-2 has-[:checked]:ring-primary"
              >
                <input type="radio" name="type" value={t} defaultChecked={i === 0} className="accent-[var(--primary)]" />
                <span>
                  {THEMES[t].label} <span lang="ur">{THEMES[t].labelUrdu}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="mt-4 block text-sm font-medium">
          Event name
          <input name="name" required maxLength={80} placeholder="Ayesha weds Bilal" className={input} />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Your name (how guests will see you)
          <input name="ownerName" required maxLength={60} placeholder="Abbu" className={input} />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Date and time <span className="font-normal text-muted">(optional)</span>
          <input name="startsAt" type="datetime-local" className={input} />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Location <span className="font-normal text-muted">(optional)</span>
          <input name="location" maxLength={120} placeholder="Lahore, Pearl Continental" className={input} />
        </label>
      </ActionForm>
    </main>
  );
}
