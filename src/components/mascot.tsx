/**
 * "Qubi", the Mehfil mascot: a QR code with a face, a party hat and shoes. Decoration only. Colours come from the
 * theme's --c1..--c4 variables, so Qubi re-colours itself for every event type.
 */
export function QrMascot({ className = "" }: { className?: string }) {
  const ink = "var(--foreground)";
  const finder = (x: number, y: number) => (
    <g>
      <rect x={x} y={y} width="30" height="30" rx="6" fill="none" stroke={ink} strokeWidth="6" />
      <rect x={x + 9} y={y + 9} width="12" height="12" rx="2" fill={ink} />
    </g>
  );
  return (
    <svg viewBox="0 0 200 224" className={className} aria-hidden="true" role="presentation">
      {/* shadow */}
      <ellipse cx="100" cy="218" rx="52" ry="5" fill={ink} opacity="0.18" />
      {/* legs and shoes */}
      <path d="M72 188v18M128 188v18" stroke={ink} strokeWidth="6" strokeLinecap="round" />
      <path d="M58 208q0-9 13-9h8q7 0 7 9z" style={{ fill: "var(--c4)" }} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      <path d="M114 208q0-9 13-9h8q7 0 7 9z" style={{ fill: "var(--c4)" }} stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      {/* waving arm (left) and resting arm (right) */}
      <g className="animate-sway" style={{ transformOrigin: "32px 120px" }}>
        <path d="M32 120q-22-6-24-34" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" />
        <circle cx="8" cy="84" r="10" style={{ fill: "var(--c2)" }} stroke={ink} strokeWidth="4" />
      </g>
      <path d="M168 124q20 4 24 24" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" />
      <circle cx="192" cy="152" r="10" style={{ fill: "var(--c3)" }} stroke={ink} strokeWidth="4" />
      {/* body: a QR code */}
      <rect x="30" y="52" width="140" height="140" rx="26" fill="#fff" stroke={ink} strokeWidth="6" />
      {finder(46, 68)}
      {finder(124, 68)}
      {finder(46, 146)}
      {/* a few "pixels" in the empty corner */}
      <rect x="126" y="148" width="10" height="10" rx="2" fill={ink} />
      <rect x="142" y="148" width="10" height="10" rx="2" style={{ fill: "var(--c1)" }} />
      <rect x="134" y="164" width="10" height="10" rx="2" style={{ fill: "var(--c3)" }} />
      <rect x="150" y="164" width="10" height="10" rx="2" fill={ink} />
      {/* face */}
      <g className="animate-blink">
        <ellipse cx="86" cy="116" rx="5.5" ry="8" fill={ink} />
        <ellipse cx="114" cy="116" rx="5.5" ry="8" fill={ink} />
      </g>
      <circle cx="88" cy="113" r="2" fill="#fff" />
      <circle cx="116" cy="113" r="2" fill="#fff" />
      <ellipse cx="74" cy="130" rx="8" ry="5" style={{ fill: "var(--c3)" }} opacity="0.55" />
      <ellipse cx="126" cy="130" rx="8" ry="5" style={{ fill: "var(--c3)" }} opacity="0.55" />
      <path d="M88 128q12 14 24 0z" fill={ink} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M95 134q5 4 10 0" fill="none" style={{ stroke: "var(--c1)" }} strokeWidth="3" strokeLinecap="round" />
      {/* party hat */}
      <g style={{ transformOrigin: "100px 52px" }} className="animate-sway">
        <path d="M100 4 76 54h48z" style={{ fill: "var(--c1)" }} stroke={ink} strokeWidth="5" strokeLinejoin="round" />
        <path d="M91 28l18 0M84 42l32 0" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
        <circle cx="100" cy="6" r="7" style={{ fill: "var(--c2)" }} stroke={ink} strokeWidth="4" />
      </g>
    </svg>
  );
}
