/** Fonds de section sans dégradé : hexagones du logo (fond sombre) et grille de points (fond clair). */
export function HexPattern({ className = "", opacity = 0.16 }: { className?: string; opacity?: number }) {
  return (
    <svg aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} style={{ opacity }}>
      <defs>
        <pattern id="sentinelle-hex" width="56" height="64" patternUnits="userSpaceOnUse" patternTransform="translate(0 -8)">
          <path d="M28 2 54 17v30L28 62 2 47V17Z" fill="none" stroke="#93b4f5" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#sentinelle-hex)" />
    </svg>
  );
}

export function DotGrid({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}>
      <defs>
        <pattern id="sentinelle-dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="#c3cfe6" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#sentinelle-dots)" />
    </svg>
  );
}

/** Un grand hexagone du logo en filigrane (contour fin), placé derrière un élément. Un seul motif, pas de papier peint. */
export function BigHex({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 460" className={`pointer-events-none absolute ${className}`} fill="none">
      <path d="M200 4 396 117v226L200 456 4 343V117Z" stroke="#c7d4ee" strokeWidth="1.5" />
      <path d="M200 74 335 152v156L200 386 65 308V152Z" stroke="#dbe4f6" strokeWidth="1.5" />
    </svg>
  );
}
