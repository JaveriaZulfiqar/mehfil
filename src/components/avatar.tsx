import type { AvatarSpec } from "@/db/schema";
import { renderAvatar } from "@/lib/avatar";

const SIZES = { sm: "h-8 w-8 text-base", md: "h-10 w-10 text-xl", lg: "h-16 w-16 text-3xl" } as const;

/** Cartoon avatar for a member. Decorative: the name is always shown next to it. */
export function Avatar({ spec, size = "md" }: { spec: AvatarSpec; size?: keyof typeof SIZES }) {
  const { emoji, background } = renderAvatar(spec);
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full border-2 border-accent ${SIZES[size]}`}
      style={{ background }}
    >
      {emoji}
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  const label: Record<string, string> = {
    owner: "Host",
    cohost: "Co-host",
    photographer: "Photographer",
    speaker: "Speaker",
    volunteer: "Volunteer",
  };
  if (!label[role]) return null;
  return (
    <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-foreground">
      {label[role]}
    </span>
  );
}
