/**
 * Schéma « effet réseau » de la page Partenaires.
 * Au centre, le cabinet ou la banque (seule touche Balise) équipe ses clients (traits pleins) ;
 * une fois reliés, les clients se confirment entre eux un changement de RIB ou un mail douteux (pointillés).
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

/** Petit bâtiment au trait : une entreprise cliente. */
function Shop({ x, y, ink }: { x: number; y: number; ink: string }) {
  return (
    <g fill="none" stroke={ink} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${x - 11} ${y - 2} l3 -7 h16 l3 7`} />
      <path d={`M${x - 9} ${y - 2} v11 h18 v-11`} />
      <path d={`M${x - 3} ${y + 9} v-6 h6 v6`} />
    </g>
  );
}

export function NetworkArt({ dark = false, className }: { dark?: boolean; className?: string }) {
  const ink = dark ? "#ffffff" : "#0d2556";
  const bg = dark ? "#0d2556" : "#ffffff";
  const c = { x: 230, y: 190 };
  const clients = [30, 90, 150, 210, 270, 330].map((a) => {
    const t = (a * Math.PI) / 180;
    return { x: c.x + 140 * Math.cos(t), y: c.y + 140 * Math.sin(t) };
  });
  const a11y = dark
    ? { "aria-hidden": true as const }
    : {
        role: "img" as const,
        "aria-label":
          "Au centre, votre cabinet ou votre banque équipe six entreprises clientes. Les clients sont aussi reliés entre eux : ils se confirment mutuellement un changement de RIB.",
      };

  return (
    <svg viewBox="0 0 460 440" className={className} {...a11y}>
      {dark && <rect width={460} height={440} rx={16} fill="#0d2556" />}
      {/* Les clients reliés entre eux : l'effet réseau */}
      {clients.map((p, i) => {
        const q = clients[(i + 1) % clients.length];
        return <line key={`r${i}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={ink} strokeWidth={1.5} strokeDasharray="5 6" strokeOpacity={0.75} />;
      })}
      {/* Le partenaire équipe chaque client */}
      {clients.map((p, i) => (
        <line key={`s${i}`} x1={c.x} y1={c.y} x2={p.x} y2={p.y} stroke={ink} strokeWidth={1.5} />
      ))}

      {clients.map((p, i) => (
        <g key={`c${i}`}>
          <polygon points={hex(p.x, p.y, 32)} fill={bg} stroke={ink} strokeWidth={1.5} strokeLinejoin="round" />
          <Shop x={p.x} y={p.y} ink={ink} />
        </g>
      ))}

      <polygon points={hex(c.x, c.y, 50)} fill="#f08a24" stroke="#f08a24" strokeWidth={1.5} strokeLinejoin="round" />
      <text x={c.x} y={c.y - 3} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0d2556">Votre</text>
      <text x={c.x} y={c.y + 14} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0d2556">structure</text>

      {/* Légende */}
      <g fontSize={14} fill={ink}>
        <line x1={40} y1={405} x2={76} y2={405} stroke={ink} strokeWidth={1.5} />
        <text x={86} y={410}>vous équipez</text>
        <line x1={210} y1={405} x2={246} y2={405} stroke={ink} strokeWidth={1.5} strokeDasharray="5 6" />
        <text x={256} y={410}>ils se confirment entre eux</text>
      </g>
    </svg>
  );
}
