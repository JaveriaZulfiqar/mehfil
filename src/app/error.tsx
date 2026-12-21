"use client";

import { useEffect } from "react";
import { QrMascot } from "@/components/mascot";

/** Shown when something unexpected breaks. The technical detail stays in the server logs, not on screen. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="backdrop-art min-h-screen">
      <div className="truck-band" aria-hidden="true" />
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <QrMascot className="mx-auto h-44" />
        <h1 className="mt-2 text-4xl pop-title font-bold text-white">Kuch gadbad ho gayi</h1>
        <p className="mt-2 text-muted">Something went wrong on our side. Your data is safe. Please try again.</p>
        {error.digest ? <p className="mt-1 text-xs text-muted">Reference: {error.digest}</p> : null}
        <button type="button" onClick={reset} className="mt-6 rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground shadow-[4px_4px_0_var(--c2)]">
          Try again
        </button>
      </main>
    </div>
  );
}
