/**
 * Décor de fond du hero de l'accueil : alvéoles au trait en filigrane (purement décoratif, aria-hidden).
 * Les schémas explicatifs du site sont dessinés avec le kit d'illustration (src/components/illustrations/kit.tsx).
 */
export function HeroCells({ className }: { className?: string }) {
  const cells: [number, number, number][] = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) cells.push([c * 60 + (r % 2 ? 30 : 0), r * 52, c]);
  return (
    <svg aria-hidden viewBox="0 0 360 340" preserveAspectRatio="xMinYMid slice" className={className}>
      {cells.map(([x, y, c], i) => (
        <polygon key={i} transform={`translate(${x} ${y})`} points="30,2 56,17 56,47 30,62 4,47 4,17" fill="none" stroke="#5a8ae9" strokeOpacity={0.26 - c * 0.045} strokeWidth={1.2} />
      ))}
    </svg>
  );
}
