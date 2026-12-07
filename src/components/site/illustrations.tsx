/**
 * Illustrations au trait, dans le style du logo : bleu nuit, trait 1,5, un seul accent bleu.
 * Dessinées à la main (aucune image tierce).
 */
const S = { fill: "none", stroke: "#0d2556", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const Accent = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M10 0 20 5.8v11.4L10 23 0 17.2V5.8Z" fill="#1a56cf" />
);

export function IlluSimple() {
  return (
    <svg viewBox="0 0 120 80" className="h-16 w-auto" aria-hidden>
      <g {...S}><rect x="14" y="22" width="44" height="46" rx="3" /><path d="M24 34h8M24 44h8M24 54h8M40 34h8M40 44h8M40 54h8" /><path d="M66 46h28M86 38l8 8-8 8" /></g>
      <Accent x={98} y={34} s={0.9} />
    </svg>
  );
}
export function IlluMail() {
  return (
    <svg viewBox="0 0 120 80" className="h-16 w-auto" aria-hidden>
      <g {...S}><rect x="16" y="20" width="62" height="42" rx="4" /><path d="M16 24l31 22 31-22" /></g>
      <Accent x={70} y={8} s={1.2} />
      <path d="M78 22l4 4 7-8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function IlluAction() {
  return (
    <svg viewBox="0 0 120 80" className="h-16 w-auto" aria-hidden>
      <g {...S}><rect x="18" y="14" width="56" height="54" rx="4" /><path d="M28 30h26M28 42h20M28 54h24" /><path d="M84 40h18M96 32l8 8-8 8" /></g>
      <Accent x={60} y={22} s={0.7} />
    </svg>
  );
}
export function IlluNetwork() {
  return (
    <svg viewBox="0 0 120 80" className="h-16 w-auto" aria-hidden>
      {/* Sentinelle (l'hexagone) relie les entreprises : le nœud de départ, pas un motif posé sur les traits */}
      <g {...S}><circle cx="96" cy="22" r="10" /><circle cx="96" cy="60" r="10" /><path d="M33 37l53-13M33 43l53 15" /></g>
      <Accent x={12} y={28.5} s={1} />
    </svg>
  );
}
export function IlluShop() {
  return (
    <svg viewBox="0 0 120 80" className="h-16 w-auto" aria-hidden>
      <g {...S}><path d="M20 30l6-14h68l6 14z" /><path d="M20 30c0 6 10 6 13 0 3 6 13 6 16 0 3 6 13 6 16 0 3 6 13 6 16 0 3 6 13 6 13 0" /><path d="M26 36v32h68V36" /><rect x="34" y="46" width="18" height="22" /><rect x="62" y="46" width="22" height="12" /></g>
      <Accent x={86} y={4} s={0.9} />
    </svg>
  );
}
