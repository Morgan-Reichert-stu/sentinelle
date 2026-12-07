/**
 * Schéma « protections en couches » de la page Sécurité.
 * Quatre alvéoles emboîtées autour de votre espace (la serrure, seule touche Balise) :
 * 1. adresse professionnelle, 2. double authentification, 3. appareil reconnu, 4. validation sur le téléphone.
 * Trait 1,5 px. `dark` : sur fond bleu nuit (en-tête) ; sinon sur fond clair (version mobile, dans la page).
 */

const LAYERS = ["Adresse professionnelle", "Double authentification", "Appareil reconnu", "Validation sur le téléphone"];

/** Points d'une alvéole « pointe en haut », comme celle du logo. */
function hex(cx: number, cy: number, r: number) {
  return [-90, -30, 30, 90, 150, 210]
    .map((a) => {
      const t = (a * Math.PI) / 180;
      return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
    })
    .join(" ");
}

export function SecurityLayersArt({ dark = false, className }: { dark?: boolean; className?: string }) {
  const ink = dark ? "#ffffff" : "#0d2556";
  const bg = dark ? "#0d2556" : "#ffffff";
  const cx = 160;
  const cy = 190;
  const radii = [150, 118, 86, 54];
  const bands = [134, 102, 70, 42]; // milieu de chaque couche, sur l'axe vertical
  const a11y = dark
    ? { "aria-hidden": true as const }
    : { role: "img" as const, "aria-label": `Quatre protections emboîtées autour de votre espace : ${LAYERS.map((l, i) => `${i + 1}. ${l}`).join(", ")}.` };

  return (
    <svg viewBox="0 0 560 380" className={className} {...a11y}>
      {dark && <rect width={560} height={380} rx={16} fill="#0d2556" />}
      {radii.map((r, i) => (
        <polygon key={r} points={hex(cx, cy, r)} fill="none" stroke={ink} strokeWidth={1.5} strokeLinejoin="round" strokeOpacity={0.4 + i * 0.2} />
      ))}
      {/* Votre espace : la serrure du logo, seule touche de couleur */}
      <polygon points={hex(cx, cy, 28)} fill="#f08a24" stroke="#f08a24" strokeWidth={1.5} strokeLinejoin="round" />
      <rect x={cx - 9} y={cy - 3} width={18} height={14} rx={2} fill="none" stroke="#0d2556" strokeWidth={1.8} />
      <path d={`M${cx - 5.5} ${cy - 3} v-4.5 a5.5 5.5 0 0 1 11 0 v4.5`} fill="none" stroke="#0d2556" strokeWidth={1.8} />

      {/* Numéros posés dans chaque couche */}
      {bands.map((b, i) => (
        <g key={b}>
          <circle cx={cx} cy={cy - b} r={10} fill={bg} stroke={ink} strokeWidth={1.5} />
          <text x={cx} y={cy - b + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={ink} className="font-mono">
            {i + 1}
          </text>
        </g>
      ))}

      {/* Légende */}
      <g fontSize={15} fill={ink}>
        {LAYERS.map((l, i) => (
          <g key={l} transform={`translate(336 ${96 + i * 44})`}>
            <circle cx={10} cy={-5} r={10} fill="none" stroke={ink} strokeWidth={1.5} />
            <text x={10} y={-1} textAnchor="middle" fontSize={12} fontWeight={600} className="font-mono">{i + 1}</text>
            <text x={30} y={0}>{l}</text>
          </g>
        ))}
        <g transform={`translate(336 ${96 + 4 * 44 + 6})`}>
          <polygon points={hex(10, -5, 10)} fill="#f08a24" />
          <text x={30} y={0} fontWeight={600}>Votre espace</text>
        </g>
      </g>
    </svg>
  );
}
