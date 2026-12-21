import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Jhalar, TruckBand } from "@/components/truck-art";

export const metadata: Metadata = { title: "Invite link not valid · Mehfil", robots: { index: false } };

/** Shown for an unknown, revoked or replaced personal link. It never says which, so links cannot be probed. */
export default function InviteInvalidPage() {
  return (
    <div className="backdrop-art min-h-screen">
      <TruckBand />
      <header className="hero-art px-4 py-10 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-white text-primary shadow-[3px_3px_0_var(--c2)]">
          <Icon name="lock" size={30} />
        </span>
        <h1 className="mt-3 text-5xl pop-title font-bold text-white">Yeh link kaam nahi kar raha</h1>
        <p className="mt-1 opacity-95">This invite link is not valid any more.</p>
      </header>
      <Jhalar />
      <main className="mx-auto max-w-md px-4 py-10">
        <section className="bg-surface border-border rounded-[var(--radius)] p-5 text-center">
          <p>
            The link may have been replaced, switched off, or you may have left this mehfil. Ask the host to send you a
            new personal link.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground shadow-[4px_4px_0_var(--c2)]"
          >
            Go to Mehfil home
          </Link>
        </section>
      </main>
    </div>
  );
}
