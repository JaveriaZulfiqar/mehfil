"use client";

import { useEffect } from "react";

/** Registers the offline/installable service worker in production only (it would get in the way of dev reloads). */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Installability is a nicety; ignore registration failures.
      });
    }
  }, []);
  return null;
}
