/**
 * Schéma au trait : le déroulé type d'une arnaque au virement, et le moment où Sentinelle intervient.
 * Message → pression → changement de RIB → [Sentinelle vérifie et alerte] → virement.
 * `dark` : trait blanc pour l'en-tête bleu nuit ; sinon trait Nuit pour le corps de page.
 * Texte équivalent : la liste « Le déroulé type » de la page (le schéma lui-même est décoratif pour les lecteurs d'écran).
 */
export function ScamFlowArt({ dark = true, className = "h-auto w-[26rem]" }: { dark?: boolean; className?: string }) {
  const ink = dark ? "#ffffff" : "#0d2556";
  const S = { fill: "none", stroke: ink, strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const soft = { ...S, strokeOpacity: 0.55 };
  const beacon = "#f08a24";
  const steps = [
    { x: 50, l1: "1. Un message", l2: "crédible" },
    { x: 150, l1: "2. L'urgence,", l2: "le secret" },
    { x: 250, l1: "3. Un nouveau", l2: "RIB" },
    { x: 400, l1: "4. Le virement", l2: "part" },
  ];
  return (
    <svg aria-hidden viewBox="0 0 450 260" className={`${className} text-[13px]`} fill={ink}>
      {/* Liens entre les étapes */}
      <path d="M80 130h40M180 130h40" {...S} />
      <path d="M114 125l6 5-6 5M214 125l6 5-6 5" {...S} />
      <path d="M280 130h26" {...S} />
      <path d="M344 130h26" {...soft} strokeDasharray="4 5" />
      <path d="M364 125l6 5-6 5" {...soft} />

      {/* 1. Le message */}
      <rect x="22" y="112" width="56" height="38" rx="5" {...S} />
      <path d="M22 116l28 18 28-18" {...S} />
      {/* 2. La pression : un chronomètre */}
      <circle cx="150" cy="132" r="20" {...S} />
      <path d="M150 120v12l8 6M144 106h12M150 106v6" {...S} />
      {/* 3. Le nouveau RIB : une carte de coordonnées avec une flèche de remplacement */}
      <rect x="222" y="112" width="56" height="38" rx="4" {...S} />
      <path d="M230 124h22M230 134h36M230 142h14" {...soft} />
      <path d="M262 96c10 0 16 6 16 14M274 106l4 5 4-5" {...S} />
      {/* 4. Le virement : la banque */}
      <path d="M376 122l24-14 24 14z" {...soft} />
      <path d="M382 126v20M394 126v20M406 126v20M418 126v20M372 150h56" {...soft} />

      {/* Sentinelle : l'alvéole Balise posée sur le chemin, avant le paiement */}
      <polygon points="325,108 344,119 344,141 325,152 306,141 306,119" fill={beacon} stroke={beacon} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M317 130l6 6 10-11" fill="none" stroke="#0d2556" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M325 100V62" {...S} strokeDasharray="2 4" />
      <text x="325" y="36" textAnchor="middle" fontWeight={700}>Sentinelle vérifie et alerte</text>
      <text x="325" y="54" textAnchor="middle" fillOpacity={0.85}>avant le paiement</text>

      {steps.map((s) => (
        <g key={s.x}>
          <text x={s.x} y="186" textAnchor="middle" fontWeight={600}>{s.l1}</text>
          <text x={s.x} y="204" textAnchor="middle" fillOpacity={0.85}>{s.l2}</text>
        </g>
      ))}
      <text x="225" y="244" textAnchor="middle" fillOpacity={0.75}>Ici, l&apos;escroc ne pirate rien : il convainc.</text>
    </svg>
  );
}
