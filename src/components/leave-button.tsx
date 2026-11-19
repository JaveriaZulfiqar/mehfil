"use client";

import { useState } from "react";
import { leaveEventAction } from "@/app/extra-actions";
import { Icon } from "./icons";

/** "Leave this mehfil" with an inline confirmation. The host cannot leave; they delete the event instead. */
export function LeaveButton({
  slug,
  eventName,
  owner = false,
  className = "",
}: {
  slug: string;
  eventName: string;
  owner?: boolean;
  className?: string;
}) {
  const [confirm, setConfirm] = useState(false);

  if (owner) {
    return (
      <p className={`text-xs text-muted ${className}`}>
        You are the host of this mehfil. To close it, delete it from the Guests page.
      </p>
    );
  }

  if (confirm) {
    return (
      <form action={leaveEventAction.bind(null, slug)} className={`space-y-2 ${className}`}>
        <p className="text-sm font-semibold">Leave “{eventName}”?</p>
        <p className="text-xs text-muted">
          Your link will stop working and the host will see that you left. You will need a new link to join again.
        </p>
        <div className="flex gap-2">
          <button type="submit" className="rounded-full bg-red-700 px-4 py-2 text-sm font-bold text-white">
            Yes, leave
          </button>
          <button
            type="button"
            onClick={() => setConfirm(false)}
            className="rounded-full border-2 border-border px-4 py-2 text-sm font-semibold"
          >
            Stay
          </button>
        </div>
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirm(true)}
      className={`flex items-center justify-center gap-2 rounded-full border-2 border-red-300 px-4 py-2 text-sm font-bold text-red-800 ${className}`}
    >
      <Icon name="logout" size={16} /> Leave this mehfil
    </button>
  );
}
