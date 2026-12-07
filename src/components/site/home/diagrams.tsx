/**
 * Schémas au trait de la page d'accueil (identité : trait 1,5 Nuit, alvéoles du logo, une seule touche de couleur).
 * Chacun EXPLIQUE quelque chose et porte un texte équivalent (role="img" + aria-label).
 * Aucune donnée fictive : seulement des rôles (« un client », « votre banque »), jamais de nom.
 */
const NIGHT = "#0d2556";
const BLUE = "#1a56cf";
const BEACON = "#f08a24";
const S = { fill: "none", stroke: NIGHT, strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const T = { fill: NIGHT, fontFamily: "inherit", fontSize: 14, fontWeight: 600 } as const;

/** Hexagone « pointe en haut » centré en (cx, cy), de rayon r. */
function hex(cx: number, cy: number, r: number) {
  const h = r * 0.866;
  return `${cx},${cy - r} ${cx + h},${cy - r / 2} ${cx + h},${cy + r / 2} ${cx},${cy + r} ${cx - h},${cy + r / 2} ${cx - h},${cy - r / 2}`;
}

/**
 * Le réseau en alvéoles : un client doute, le vrai fournisseur dément (balise),
 * et chacun de ses autres clients reçoit l'alerte.
 */
export function NetworkCells({ className }: { className?: string }) {
  const clients: { c: [number, number]; from: [number, number]; to: [number, number] }[] = [
    { c: [420, 52], from: [286, 112], to: [392, 66] },
    { c: [446, 140], from: [298, 140], to: [412, 140] },
    { c: [420, 228], from: [286, 168], to: [392, 214] },
  ];
  return (
    <svg viewBox="0 0 484 280" role="img" aria-label="Un client demande au fournisseur s'il a changé d'IBAN. Le fournisseur répond que ce n'est pas lui. Ses autres clients reçoivent l'alerte." className={className}>
      {/* Le client qui doute */}
      <polygon points={hex(48, 140, 42)} {...S} />
      <text x={48} y={145} textAnchor="middle" {...T} fontSize={15}>Vous</text>
      <path d="M96 128h102" {...S} />
      <path d="M190 122l8 6-8 6" {...S} />
      <text x={147} y={114} textAnchor="middle" {...T} fontWeight={500}>« C&apos;est vous ? »</text>
      <path d="M198 154H96" {...S} strokeDasharray="4 4" />
      <path d="M104 148l-8 6 8 6" {...S} />
      <text x={147} y={180} textAnchor="middle" {...T} fontWeight={500}>« Pas nous »</text>
      {/* Le vrai fournisseur : seule touche de couleur (le signal) */}
      <polygon points={hex(252, 140, 52)} fill={BEACON} stroke={BEACON} strokeWidth={1.5} strokeLinejoin="round" />
      <text x={252} y={136} textAnchor="middle" {...T}>Le vrai</text>
      <text x={252} y={153} textAnchor="middle" {...T}>fournisseur</text>
      {/* Ses autres clients prévenus */}
      {clients.map(({ c: [x, y], from, to }) => (
        <g key={`${x}-${y}`}>
          <path d={`M${from[0]} ${from[1]}L${to[0]} ${to[1]}`} {...S} />
          <polygon points={hex(x, y, 32)} {...S} />
          <path d={`M${x - 9} ${y}l6 6 12-12`} fill="none" stroke={NIGHT} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}

/** Alvéoles au trait en filigrane pour le hero (sans aplat : la photo porte déjà l'orange). */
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

/**
 * Le trajet d'une information : vos outils envoient leurs événements par l'API publique,
 * Sentinelle les analyse, et ce qui cloche arrive dans « À traiter ».
 */
export function ToolsFlow({ className }: { className?: string }) {
  const tools = ["Comptabilité", "Factures", "CRM, RH"];
  return (
    <svg viewBox="0 0 520 200" role="img" aria-label="Vos outils (comptabilité, factures, CRM, logiciel RH) envoient leurs événements par l'API publique. Sentinelle les analyse. Ce qui demande votre attention arrive dans « À traiter »." className={className}>
      {tools.map((t, i) => {
        const y = 28 + i * 56;
        return (
          <g key={t}>
            <rect x={6} y={y} width={120} height={34} rx={8} {...S} />
            <text x={66} y={y + 22} textAnchor="middle" {...T} fontWeight={500}>{t}</text>
            <path d={`M126 ${y + 17}C150 ${y + 17} 150 100 172 100`} {...S} />
          </g>
        );
      })}
      {/* L'API */}
      <rect x={172} y={84} width={56} height={32} rx={8} {...S} />
      <text x={200} y={105} textAnchor="middle" {...T}>API</text>
      <path d="M228 100h28" {...S} />
      <path d="M250 94l6 6-6 6" {...S} />
      {/* Sentinelle : l'alvéole du logo, seule touche de couleur */}
      <polygon points={hex(304, 100, 44)} fill={BLUE} stroke={BLUE} strokeWidth={1.5} strokeLinejoin="round" />
      <rect x={293} y={98} width={22} height={17} rx={3} fill="none" stroke="#fff" strokeWidth={1.8} />
      <path d="M298 98v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" />
      <text x={304} y={170} textAnchor="middle" {...T}>Analyse</text>
      <path d="M352 100h28" {...S} />
      <path d="M374 94l6 6-6 6" {...S} />
      {/* « À traiter » */}
      <rect x={384} y={52} width={130} height={96} rx={10} {...S} />
      <text x={449} y={76} textAnchor="middle" {...T}>À traiter</text>
      <path d="M398 88h102" {...S} strokeOpacity={0.4} />
      {[104, 124].map((y) => (
        <g key={y}>
          <polygon points={hex(406, y, 5)} {...S} />
          <path d={`M418 ${y}h${y === 104 ? 76 : 56}`} {...S} />
        </g>
      ))}
    </svg>
  );
}

/** Version verticale du trajet, lisible sur téléphone (mêmes étapes, mêmes mots). */
export function ToolsFlowVertical({ className }: { className?: string }) {
  const tools = ["Compta", "Factures", "CRM, RH"];
  return (
    <svg viewBox="0 0 300 420" role="img" aria-label="Vos outils (comptabilité, factures, CRM, logiciel RH) envoient leurs événements par l'API publique. Sentinelle les analyse. Ce qui demande votre attention arrive dans « À traiter »." className={className}>
      {tools.map((t, i) => {
        const x = 4 + i * 100;
        return (
          <g key={t}>
            <rect x={x} y={6} width={92} height={36} rx={8} {...S} />
            <text x={x + 46} y={29} textAnchor="middle" {...T} fontWeight={500}>{t}</text>
            <path d={`M${x + 46} 42C${x + 46} 62 150 58 150 78`} {...S} />
          </g>
        );
      })}
      <rect x={118} y={78} width={64} height={34} rx={8} {...S} />
      <text x={150} y={100} textAnchor="middle" {...T}>API</text>
      <path d="M150 112v26" {...S} />
      <path d="M144 132l6 6 6-6" {...S} />
      <polygon points={hex(150, 190, 46)} fill={BLUE} stroke={BLUE} strokeWidth={1.5} strokeLinejoin="round" />
      <rect x={139} y={188} width={22} height={17} rx={3} fill="none" stroke="#fff" strokeWidth={1.8} />
      <path d="M144 188v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" />
      <text x={214} y={195} {...T}>Analyse</text>
      <path d="M150 240v26" {...S} />
      <path d="M144 260l6 6 6-6" {...S} />
      <rect x={60} y={270} width={180} height={110} rx={10} {...S} />
      <text x={150} y={296} textAnchor="middle" {...T}>À traiter</text>
      <path d="M76 310h148" {...S} strokeOpacity={0.4} />
      {[330, 354].map((y) => (
        <g key={y}>
          <polygon points={hex(84, y, 6)} {...S} />
          <path d={`M98 ${y}h${y === 330 ? 116 : 86}`} {...S} />
        </g>
      ))}
    </svg>
  );
}

/**
 * Qui paie ? Votre banque, votre expert-comptable ou votre assureur équipe l'entreprise, qui ne paie rien.
 */
export function WhoPays({ className }: { className?: string }) {
  const payers = [
    { label: "Votre banque", x: 70 },
    { label: "Votre expert-comptable", x: 220 },
    { label: "Votre assureur", x: 370 },
  ];
  return (
    <svg viewBox="0 0 440 250" role="img" aria-label="Votre banque, votre expert-comptable ou votre assureur équipe votre entreprise. Pour votre entreprise : 0 euro." className={className}>
      {payers.map((p) => (
        <g key={p.label}>
          <polygon points={hex(p.x, 46, 30)} {...S} />
          <circle cx={p.x} cy={46} r={4} fill={NIGHT} />
          <text x={p.x} y={98} textAnchor="middle" {...T} fontWeight={500} fontSize={p.label.length > 16 ? 13 : 14}>{p.label}</text>
          <path d={`M${p.x} 108C${p.x} 140 220 130 220 150`} {...S} />
        </g>
      ))}
      <path d="M214 144l6 8 6-8" {...S} />
      <polygon points={hex(220, 192, 42)} fill={NIGHT} stroke={NIGHT} strokeWidth={1.5} strokeLinejoin="round" />
      <text x={220} y={188} textAnchor="middle" fill="#fff" fontFamily="inherit" fontSize={13} fontWeight={600}>Votre</text>
      <text x={220} y={203} textAnchor="middle" fill="#fff" fontFamily="inherit" fontSize={13} fontWeight={600}>entreprise</text>
      {/* La pastille « 0 € » : la touche Balise, texte Nuit */}
      <rect x={278} y={176} width={72} height={30} rx={15} fill={BEACON} />
      <text x={314} y={196} textAnchor="middle" {...T} fontSize={15}>0 €</text>
    </svg>
  );
}
