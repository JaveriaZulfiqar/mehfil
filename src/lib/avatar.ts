import type { AvatarSpec } from "@/db/schema";

type Pack = AvatarSpec["pack"];

/** Cartoon-style emoji per event type. Real illustrated packs can replace these later without schema changes. */
export const AVATAR_PACKS: Record<Pack, string[]> = {
  shadi: ["👰", "🤵", "🧕", "👳", "👵", "👴", "👧", "🧒", "💃", "🕺", "🪔", "🎇", "🍬", "🌸"],
  trip: ["🧗", "🚙", "⛺", "🏔️", "🏕️", "🎒", "🧭", "🚌", "☕", "🧢", "📸", "🌄"],
  seminar: ["🎤", "🧑‍💻", "📚", "💡", "🎓", "🧠", "🖊️", "🔬", "📊", "🏆"],
  dawat: ["🍛", "☕", "🍗", "🥘", "🍰", "🫖", "🍉", "🥭", "🧁", "🍢"],
};

const COLORS = ["#fde68a", "#fbcfe8", "#bfdbfe", "#bbf7d0", "#fed7aa", "#ddd6fe", "#fecaca", "#a7f3d0"];

/** Small, fast, deterministic string hash (FNV-1a). Not for security. */
function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function generateAvatar(pack: Pack, seed: string): AvatarSpec {
  return { pack, seed };
}

/** Resolve an avatar spec to what the UI draws. Same seed always gives the same look. */
export function renderAvatar(spec: AvatarSpec): { emoji: string; background: string } {
  const emojis = AVATAR_PACKS[spec.pack] ?? AVATAR_PACKS.dawat;
  const h = hash(spec.seed);
  const chosen = spec.parts?.emoji;
  return {
    emoji: chosen && emojis.includes(chosen) ? chosen : emojis[h % emojis.length],
    background: COLORS[(h >>> 8) % COLORS.length],
  };
}
