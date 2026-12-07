// Copie des anciennes vignettes (commit d3f6b8b), pour la comparaison seulement.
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
export function IlluNetwork() {
  return (
    <svg viewBox="0 0 120 80" className="h-16 w-auto" aria-hidden>
      {/* Sentinelle (l'hexagone) relie les entreprises : le nœud de départ, pas un motif posé sur les traits */}
      <g {...S}><circle cx="96" cy="22" r="10" /><circle cx="96" cy="60" r="10" /><path d="M33 37l53-13M33 43l53 15" /></g>
      <Accent x={12} y={28.5} s={1} />
    </svg>
  );
}
