/**
 * Schéma « nos principes » de la page Équipe : l'alvéole du logo (la serrure, seule touche Balise)
 * entourée des quatre principes qui guident chaque choix. Chaque principe est une alvéole voisine.
 * Trait 1,5 px. `dark` : sur fond bleu nuit (en-tête) ; sinon sur fond clair (version mobile, dans la page).
 */

function hex(cx: number, cy: number, r: number) {
  return [-90, -30, 30, 90, 150, 210]
    .map((a) => {
      const t = (a * Math.PI) / 180;
      return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
    })
    .join(" ");
}

export const PRINCIPLE_LABELS = ["Alerter, pas bloquer", "Les règles jugent", "Le moins de données", "Gratuit pour l'entreprise"];

const LINES = [["Alerter,", "pas bloquer"], ["Les règles", "jugent"], ["Le moins", "de données"], ["Gratuit pour", "l'entreprise"]];

export function PrinciplesArt({ dark = false, className }: { dark?: boolean; className?: string }) {
  const ink = dark ? "#ffffff" : "#0d2556";
  const c = { x: 260, y: 200 };
  const r = 52;
  const d = 2 * r * 0.866 + 8; // alvéoles voisines, séparées d'un fin joint
  const cells = [-120, -60, 60, 120].map((a) => {
    const t = (a * Math.PI) / 180;
    return { x: c.x + d * Math.cos(t), y: c.y + d * Math.sin(t) };
  });
  const s = { fill: "none", stroke: ink, strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const a11y = dark
    ? { "aria-hidden": true as const }
    : { role: "img" as const, "aria-label": `Le logo de Sentinelle entouré de nos quatre principes : ${PRINCIPLE_LABELS.join(", ")}.` };

  return (
    <svg viewBox="0 0 520 400" className={className} {...a11y}>
      {dark && <rect width={520} height={400} rx={16} fill="#0d2556" />}
      {/* Alvéoles voisines encore vides : le réseau qui grandit */}
      {[180, 0].map((a) => {
        const t = (a * Math.PI) / 180;
        return <polygon key={a} points={hex(c.x + d * Math.cos(t), c.y + d * Math.sin(t), r)} {...s} strokeDasharray="4 6" strokeOpacity={0.6} />;
      })}

      {cells.map((p, i) => (
        <polygon key={i} points={hex(p.x, p.y, r)} {...s} />
      ))}

      {/* 1. Alerter, pas bloquer : une cloche */}
      <g {...s} transform={`translate(${cells[0].x} ${cells[0].y})`}>
        <path d="M-11 6 v-7 a11 11 0 0 1 22 0 v7 l3 4 h-28 z" />
        <path d="M-4 14 a4 4 0 0 0 8 0" />
      </g>
      {/* 2. Les règles jugent : une liste cochée */}
      <g {...s} transform={`translate(${cells[1].x} ${cells[1].y})`}>
        <path d="M-14 -9 l3 3 l5 -6 M-14 3 l3 3 l5 -6 M-14 15 l3 3 l5 -6" />
        <path d="M0 -8 h14 M0 4 h14 M0 16 h10" />
      </g>
      {/* 3. Le moins de données : un dossier presque vide */}
      <g {...s} transform={`translate(${cells[2].x} ${cells[2].y})`}>
        <path d="M-15 -10 h10 l4 4 h16 v20 h-30 z" />
        <path d="M-6 4 h12" />
      </g>
      {/* 4. Gratuit pour l'entreprise : zéro euro */}
      <text x={cells[3].x} y={cells[3].y + 8} textAnchor="middle" fontSize={22} fontWeight={600} fill={ink}>0 €</text>

      {/* Le logo au centre : la serrure */}
      <polygon points={hex(c.x, c.y, r)} fill="#f08a24" stroke="#f08a24" strokeWidth={1.5} strokeLinejoin="round" />
      <rect x={c.x - 13} y={c.y - 4} width={26} height={20} rx={3} fill="none" stroke="#0d2556" strokeWidth={2} />
      <path d={`M${c.x - 8} ${c.y - 4} v-7 a8 8 0 0 1 16 0 v7`} fill="none" stroke="#0d2556" strokeWidth={2} />

      {/* Légendes, sur deux lignes, à l'extérieur de chaque alvéole */}
      <g fontSize={15} fill={ink}>
        {cells.map((p, i) => {
          const left = i === 0 || i === 3;
          const x = left ? p.x - r * 0.866 - 14 : p.x + r * 0.866 + 14;
          return (
            <text key={i} x={x} y={p.y - 4} textAnchor={left ? "end" : "start"}>
              <tspan x={x}>{LINES[i][0]}</tspan>
              <tspan x={x} dy={19}>{LINES[i][1]}</tspan>
            </text>
          );
        })}
      </g>
    </svg>
  );
}
