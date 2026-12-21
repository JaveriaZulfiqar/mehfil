import type { ReactNode } from "react";
import type { EventType } from "@/themes";

/* Hand-drawn, decoration-only illustrations in the jingle-truck style. Colours come from the theme's
 * --c1..--c4 variables, so the same drawing re-colours itself for every event type. */

const fill = (v: string) => ({ fill: `var(${v})` });
const stroke = (v: string) => ({ stroke: `var(${v})` });

export function Flower({ size = 48, className = "" }: { size?: number; className?: string }) {
  const outer = Array.from({ length: 8 }, (_, i) => i * 45);
  const inner = Array.from({ length: 8 }, (_, i) => i * 45 + 22.5);
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true" className={className}>
      {outer.map((a) => (
        <ellipse key={a} cx="0" cy="-27" rx="11" ry="19" transform={`rotate(${a})`} style={fill("--c1")} stroke="var(--foreground)" strokeWidth="2" />
      ))}
      {inner.map((a) => (
        <ellipse key={a} cx="0" cy="-19" rx="6" ry="11" transform={`rotate(${a})`} style={fill("--c2")} stroke="var(--foreground)" strokeWidth="1.5" />
      ))}
      <circle r="12" style={fill("--c3")} stroke="var(--foreground)" strokeWidth="2" />
      <circle r="5" fill="#fff" />
    </svg>
  );
}

function Paisley({ x, y, s = 1, rot = 0, c = "--c3" }: { x: number; y: number; s?: number; rot?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M0 0 C 22 -34 56 -12 44 22 C 38 44 8 46 -2 26 C -9 12 -5 4 0 0 Z" style={fill(c)} stroke="var(--foreground)" strokeWidth="2.5" />
      <path d="M10 8 C 22 -8 36 2 30 18 C 26 28 12 28 10 18 Z" fill="#fff" opacity="0.85" />
      <circle cx="22" cy="14" r="4" style={fill("--c2")} />
    </g>
  );
}

function Leaf({ x, y, rot, s = 1 }: { x: number; y: number; rot: number; s?: number }) {
  return <path d="M0 0 C 10 -14 26 -14 34 0 C 26 14 10 14 0 0 Z" transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} style={fill("--c4")} stroke="var(--foreground)" strokeWidth="1.5" />;
}

function ShadiArt() {
  return (
    <>
      <Leaf x={150} y={118} rot={-20} />
      <Leaf x={186} y={116} rot={200} />
      <Paisley x={32} y={34} s={0.9} rot={-30} c="--c1" />
      <Paisley x={46} y={104} s={0.7} rot={20} c="--c3" />
      <g transform="translate(106 10) scale(1.1)">
        <Flower size={110} />
      </g>
      <g transform="translate(96 100)">
        <Flower size={44} />
      </g>
      {/* diya */}
      <g transform="translate(40 136)">
        <path d="M-22 -2 Q 0 28 22 -2 Z" style={fill("--c2")} stroke="var(--foreground)" strokeWidth="2" />
        <g className="animate-flicker" style={{ transformOrigin: "0 -4px" }}>
          <path d="M0 -4 C -9 -14 -3 -24 0 -30 C 3 -24 9 -14 0 -4 Z" style={fill("--c1")} stroke="var(--foreground)" strokeWidth="1.5" />
          <path d="M0 -5 C -4 -10 -1 -16 0 -19 C 1 -16 4 -10 0 -5 Z" fill="#fff4b0" />
        </g>
      </g>
    </>
  );
}

function TripArt() {
  return (
    <>
      <circle cx="196" cy="30" r="17" style={fill("--c2")} stroke="var(--foreground)" strokeWidth="2.5" />
      <path d="M-10 118 L 52 40 L 84 84 L 112 56 L 166 118 Z" style={fill("--c4")} stroke="var(--foreground)" strokeWidth="2.5" />
      <path d="M52 40 L 38 58 L 48 54 L 56 62 L 62 52 Z" fill="#fff" />
      <path d="M96 118 L 150 52 L 214 118 Z" style={fill("--c3")} stroke="var(--foreground)" strokeWidth="2.5" />
      <path d="M150 52 L 138 68 L 146 64 L 152 72 L 160 62 Z" fill="#fff" />
      <path d="M0 122 H 240" stroke="var(--foreground)" strokeWidth="3" opacity="0.7" strokeDasharray="14 10" />
      <g className="animate-drive">
        <g transform="translate(34 62)">
          {/* cargo box with the painted arch */}
          <rect x="0" y="0" width="104" height="56" rx="6" fill="#fff" style={stroke("--c2")} strokeWidth="4" />
          <path d="M12 52 V 30 Q 52 -6 92 30 V 52 Z" style={fill("--c1")} stroke="var(--foreground)" strokeWidth="2" />
          <path d="M26 52 V 34 Q 52 12 78 34 V 52 Z" style={fill("--c2")} />
          <circle cx="52" cy="42" r="6" fill="#fff" />
          {/* cab */}
          <path d="M104 14 H 128 L 142 34 V 56 H 104 Z" style={fill("--c3")} stroke="var(--foreground)" strokeWidth="3" />
          <path d="M112 20 H 124 L 134 34 H 112 Z" fill="#dff3ff" />
          {/* wheels */}
          <circle cx="26" cy="60" r="11" fill="#2b2b2b" stroke="var(--foreground)" strokeWidth="2" />
          <circle cx="26" cy="60" r="4" style={fill("--c2")} />
          <circle cx="76" cy="60" r="11" fill="#2b2b2b" stroke="var(--foreground)" strokeWidth="2" />
          <circle cx="76" cy="60" r="4" style={fill("--c2")} />
          <circle cx="124" cy="60" r="11" fill="#2b2b2b" stroke="var(--foreground)" strokeWidth="2" />
          <circle cx="124" cy="60" r="4" style={fill("--c2")} />
          {/* bunting on the box */}
          {[8, 30, 52, 74, 96].map((x, i) => (
            <path key={x} d={`M${x} 0 l 8 0 l -4 9 Z`} style={fill(["--c3", "--c4", "--c1", "--c2", "--c3"][i])} />
          ))}
        </g>
      </g>
    </>
  );
}

function SeminarArt() {
  return (
    <>
      <Paisley x={30} y={30} s={0.8} rot={-20} c="--c3" />
      <g transform="translate(150 20)">
        {/* microphone */}
        <rect x="-16" y="0" width="32" height="52" rx="16" style={fill("--c1")} stroke="var(--foreground)" strokeWidth="3" />
        {[10, 20, 30, 40].map((y) => (
          <path key={y} d={`M-12 ${y} H 12`} stroke="var(--foreground)" strokeWidth="2" opacity="0.7" />
        ))}
        <path d="M-26 40 Q -26 74 0 74 Q 26 74 26 40" fill="none" style={stroke("--c2")} strokeWidth="5" strokeLinecap="round" />
        <path d="M0 74 V 100" style={stroke("--c2")} strokeWidth="5" strokeLinecap="round" />
        <path d="M-22 104 H 22" style={stroke("--c2")} strokeWidth="6" strokeLinecap="round" />
      </g>
      {/* open book */}
      <g transform="translate(26 92)">
        <path d="M0 0 Q 28 -10 56 4 V 44 Q 28 30 0 40 Z" style={fill("--c3")} stroke="var(--foreground)" strokeWidth="2.5" />
        <path d="M112 0 Q 84 -10 56 4 V 44 Q 84 30 112 40 Z" style={fill("--c4")} stroke="var(--foreground)" strokeWidth="2.5" />
        <path d="M10 14 Q 28 8 46 16 M10 24 Q 28 18 46 26 M66 16 Q 84 8 102 14 M66 26 Q 84 18 102 24" stroke="var(--foreground)" strokeWidth="2" fill="none" opacity="0.85" />
      </g>
      <g transform="translate(194 102)">
        <Flower size={40} />
      </g>
      <path d="M92 30 l 4 10 l 10 4 l -10 4 l -4 10 l -4 -10 l -10 -4 l 10 -4 Z" style={fill("--c2")} stroke="var(--foreground)" strokeWidth="1.5" className="animate-flicker" />
    </>
  );
}

function DawatArt() {
  return (
    <>
      <Leaf x={20} y={126} rot={-30} />
      <g transform="translate(78 44)">
        {/* deg (cooking pot) */}
        <path d="M-6 30 H 118 L 108 90 Q 56 108 4 90 Z" style={fill("--c3")} stroke="var(--foreground)" strokeWidth="3" />
        <path d="M0 44 H 112 M 2 60 H 110" stroke="var(--foreground)" strokeWidth="2.5" opacity="0.8" strokeDasharray="6 5" />
        <ellipse cx="56" cy="30" rx="64" ry="12" style={fill("--c2")} stroke="var(--foreground)" strokeWidth="3" />
        <path d="M-12 40 q -14 0 -14 14 q 0 12 14 12" fill="none" style={stroke("--c2")} strokeWidth="5" strokeLinecap="round" />
        <path d="M124 40 q 14 0 14 14 q 0 12 -14 12" fill="none" style={stroke("--c2")} strokeWidth="5" strokeLinecap="round" />
        <circle cx="56" cy="14" r="7" style={fill("--c1")} stroke="var(--foreground)" strokeWidth="2" />
        {[34, 56, 78].map((x, i) => (
          <path key={x} d={`M${x} 6 q -7 -10 0 -18 q 7 -8 0 -18`} fill="none" stroke="#c9c9c9" strokeWidth="3" strokeLinecap="round" className="animate-steam" style={{ animationDelay: `${i * 0.5}s` }} />
        ))}
      </g>
      <g transform="translate(190 98)">
        <Flower size={44} />
      </g>
      <g transform="translate(34 74)">
        {/* chai cup */}
        <path d="M0 0 H 34 L 30 30 Q 17 38 4 30 Z" fill="#fff" style={stroke("--c1")} strokeWidth="3" />
        <path d="M34 6 q 12 0 12 10 q 0 10 -12 10" fill="none" style={stroke("--c1")} strokeWidth="3" />
        <path d="M4 8 H 30" style={stroke("--c2")} strokeWidth="3" />
      </g>
    </>
  );
}

const ART: Record<EventType, () => ReactNode> = {
  shadi: ShadiArt,
  trip: TripArt,
  seminar: SeminarArt,
  dawat: DawatArt,
};

/** The big illustration for an event type. */
export function HeroArt({ type, className = "" }: { type: EventType; className?: string }) {
  const Art = ART[type];
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true" className={className} role="presentation">
      <Art />
    </svg>
  );
}

export function TruckBand({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`truck-band ${className}`} />;
}

export function Jhalar({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`jhalar ${className}`} />;
}

/** Page header for event sections: painted banner, title in English with the Urdu beneath, bunting underneath. */
export function SectionHeader({
  type,
  title,
  urdu,
  subtitle,
  children,
}: {
  type: EventType;
  title: string;
  urdu?: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <header>
      <div className="hero-art px-4 py-5">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="pop-title text-4xl font-bold leading-tight text-white">
              {title}
              {urdu ? (
                <span lang="ur" className="ms-3 text-xl font-semibold opacity-95">
                  {urdu}
                </span>
              ) : null}
            </h1>
            {subtitle ? <p className="mt-1 text-sm opacity-95">{subtitle}</p> : null}
            {children}
          </div>
          <HeroArt type={type} className="hidden h-20 w-32 shrink-0 sm:block" />
        </div>
      </div>
      <Jhalar />
    </header>
  );
}
