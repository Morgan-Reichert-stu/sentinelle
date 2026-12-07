import type { ReactNode } from "react";

/**
 * KIT D'ILLUSTRATION SENTINELLE (docs/IDENTITE-DE-MARQUE.md).
 * Une seule grammaire pour toutes les images du site :
 *  - aplats de couleur + contour Nuit de 2 px, coins arrondis, aucune ombre ni dégradé ;
 *  - palette fixe (P) ; l'orange Balise est réservé à CE QUI DEMANDE L'ATTENTION (une touche par scène) ;
 *  - personnages géométriques sans visage (on s'y projette), plusieurs carnations ;
 *  - la Sentinelle : l'alvéole bleue du logo, avec sa serrure, personnage récurrent.
 * Chaque élément est un <g> positionné par x, y (coin haut gauche) et s (échelle) : on compose des scènes
 * dans <Scene>, qui porte role="img", un titre et une description (accessibilité).
 * Aucune donnée fictive : pas de nom, de montant ni d'IBAN lisibles, seulement des traits de texte.
 */

export const P = {
  night: "#0d2556",
  blue: "#1a56cf",
  blueMid: "#5a8ae9",
  sky: "#eef3fd",
  skyMid: "#d9e5fb",
  skyLine: "#b6cdf7",
  white: "#ffffff",
  beacon: "#f08a24",
  beaconLight: "#fde9d3",
  green: "#0f7a55",
  greenLight: "#e7f6ef",
  red: "#b42318",
  redLight: "#fdecea",
  skin: ["#f5c9a6", "#d9a07a", "#a86b45", "#6e4429"] as const,
  hair: ["#0d2556", "#3b2a20", "#8a5a2b", "#c9c2b8"] as const,
} as const;

const SW = 2; // épaisseur de trait unique
type At = { x?: number; y?: number; s?: number };
const at = ({ x = 0, y = 0, s = 1 }: At) => `translate(${x} ${y}) scale(${s})`;

/* ---------- Cadre ---------- */

export function Scene({ w, h, title, desc, children, className, bg = true }: { w: number; h: number; title: string; desc: string; children: ReactNode; className?: string; bg?: boolean }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" className={className} xmlns="http://www.w3.org/2000/svg">
      <title>{title}</title>
      <desc>{desc}</desc>
      {bg && <rect width={w} height={h} rx={20} fill={P.sky} />}
      {children}
    </svg>
  );
}

/** Le sol : une bande arrondie sur laquelle tout se pose. */
export function Ground({ x = 0, y = 0, w = 400 }: { x?: number; y?: number; w?: number }) {
  return <rect x={x} y={y} width={w} height={12} rx={6} fill={P.skyMid} />;
}

/** Alvéoles de décor, au trait, très légères. */
export function Cells({ x = 0, y = 0, s = 1, n = 3 }: At & { n?: number }) {
  const pos = [[0, 0], [30, 17], [0, 34], [60, 0], [30, -17]].slice(0, n);
  return (
    <g transform={at({ x, y, s })} fill="none" stroke={P.skyLine} strokeWidth={1.5} aria-hidden>
      {pos.map(([cx, cy], i) => <polygon key={i} transform={`translate(${cx} ${cy})`} points="15,0 30,9 30,27 15,36 0,27 0,9" />)}
    </g>
  );
}

/* ---------- La Sentinelle ---------- */

/**
 * La Sentinelle : l'alvéole du logo avec sa serrure, sur deux petites jambes.
 * - veille : debout, attentive ;
 * - alerte : lève un fanion Balise (il se passe quelque chose) ;
 * - ok : tient une coche verte (c'est vérifié).
 */
export function Sentinelle({ mood = "veille", ...p }: At & { mood?: "veille" | "alerte" | "ok" }) {
  return (
    <g transform={at(p)}>
      <rect x={30} y={96} width={11} height={30} rx={5.5} fill={P.night} />
      <rect x={59} y={96} width={11} height={30} rx={5.5} fill={P.night} />
      <polygon points="50,4 94,29 94,79 50,104 6,79 6,29" fill={P.blue} stroke={P.night} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={50} cy={44} r={11} fill={P.white} />
      <path d="M43 51 H57 L61 74 H39 Z" fill={P.white} />
      {mood === "alerte" && (
        <g>
          <line x1={92} y1={36} x2={118} y2={-6} stroke={P.night} strokeWidth={4} strokeLinecap="round" />
          <path d="M118 -6 L146 4 L121 20 Z" fill={P.beacon} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
        </g>
      )}
      {mood === "ok" && (
        <g>
          <circle cx={108} cy={30} r={17} fill={P.green} stroke={P.night} strokeWidth={SW} />
          <path d="M100 30 L106 36 L117 24" fill="none" stroke={P.white} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

/* ---------- Personnages ---------- */

type Role = "commercante" | "comptable" | "artisan" | "banquier" | "dirigeante";
const ROLE: Record<Role, { shirt: string; hair: number; long: boolean }> = {
  commercante: { shirt: P.blue, hair: 1, long: true },
  comptable: { shirt: P.blueMid, hair: 0, long: false },
  artisan: { shirt: P.night, hair: 2, long: false },
  banquier: { shirt: P.night, hair: 3, long: false },
  dirigeante: { shirt: P.blue, hair: 0, long: true },
};

/** Personnage géométrique sans visage (buste). `skin` 0 à 3. Accessoire selon le métier. */
export function Person({ role = "commercante", skin = 0, ...p }: At & { role?: Role; skin?: 0 | 1 | 2 | 3 }) {
  const r = ROLE[role];
  const hair = P.hair[r.hair];
  return (
    <g transform={at(p)}>
      {/* corps */}
      <path d="M8 120 Q10 70 50 66 Q90 70 92 120 Z" fill={r.shirt} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      {role === "commercante" && <path d="M34 72 L34 120 L66 120 L66 72 Q50 78 34 72 Z" fill={P.white} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />}
      {role === "banquier" && <path d="M50 70 L44 84 L50 104 L56 84 Z" fill={P.blue} stroke={P.night} strokeWidth={1.5} strokeLinejoin="round" />}
      {role === "dirigeante" && <path d="M38 68 L50 90 L62 68" fill="none" stroke={P.white} strokeWidth={3} strokeLinejoin="round" />}
      {/* cou et tête */}
      <rect x={43} y={52} width={14} height={18} rx={6} fill={P.skin[skin]} />
      {r.long && <path d="M26 44 Q24 8 50 8 Q76 8 74 44 L74 62 Q64 56 60 44 L40 44 Q36 56 26 62 Z" fill={hair} />}
      <circle cx={50} cy={34} r={22} fill={P.skin[skin]} stroke={P.night} strokeWidth={SW} />
      {!r.long && <path d="M28 32 Q28 10 50 10 Q72 10 72 32 Q62 22 50 22 Q38 22 28 32 Z" fill={hair} />}
      {r.long && <path d="M28 30 Q30 12 50 12 Q70 12 72 30 Q60 20 50 22 Q40 20 28 30 Z" fill={hair} />}
      {role === "comptable" && (
        <g fill="none" stroke={P.night} strokeWidth={SW}>
          <circle cx={42} cy={36} r={6} /><circle cx={58} cy={36} r={6} /><line x1={48} y1={36} x2={52} y2={36} />
        </g>
      )}
      {role === "artisan" && <path d="M26 24 Q28 6 50 6 Q72 6 74 24 Z M22 24 H82" fill={P.beaconLight} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />}
    </g>
  );
}

/* ---------- Objets ---------- */

/** Lignes de texte factices (jamais de vrai texte : aucune donnée). */
function Lines({ x, y, w, n = 3, color = P.skyMid, gap = 10 }: { x: number; y: number; w: number; n?: number; color?: string; gap?: number }) {
  return <g>{Array.from({ length: n }, (_, i) => <rect key={i} x={x} y={y + i * gap} width={w * (i === n - 1 ? 0.6 : 1)} height={5} rx={2.5} fill={color} />)}</g>;
}

/** Ordinateur portable. `alert` : un bloc Balise à l'écran (ce qui cloche). */
export function Laptop({ alert = false, ...p }: At & { alert?: boolean }) {
  return (
    <g transform={at(p)}>
      <rect x={20} y={0} width={160} height={104} rx={10} fill={P.night} />
      <rect x={28} y={8} width={144} height={86} rx={6} fill={P.white} />
      <Lines x={40} y={22} w={90} n={2} color={P.skyLine} />
      <Lines x={40} y={44} w={110} n={2} />
      {alert && <rect x={38} y={66} width={124} height={20} rx={6} fill={P.beaconLight} stroke={P.beacon} strokeWidth={SW} />}
      <path d="M0 108 H200 L192 120 H8 Z" fill={P.white} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
    </g>
  );
}

/** Téléphone. `code` : deux cases de code saisies (validation sur le téléphone). */
export function Phone({ code = false, ok = false, ...p }: At & { code?: boolean; ok?: boolean }) {
  return (
    <g transform={at(p)}>
      <rect x={0} y={0} width={62} height={120} rx={12} fill={P.white} stroke={P.night} strokeWidth={3} />
      <rect x={22} y={7} width={18} height={5} rx={2.5} fill={P.night} />
      {code ? (
        <g>
          <rect x={10} y={44} width={18} height={22} rx={5} fill={P.white} stroke={P.blue} strokeWidth={SW} />
          <rect x={34} y={44} width={18} height={22} rx={5} fill={P.white} stroke={P.blue} strokeWidth={SW} />
          <rect x={14} y={53} width={10} height={4} rx={2} fill={P.night} />
          <rect x={38} y={53} width={10} height={4} rx={2} fill={P.night} />
          {ok && <rect x={10} y={76} width={42} height={12} rx={6} fill={P.greenLight} stroke={P.green} strokeWidth={1.5} />}
        </g>
      ) : (
        <Lines x={10} y={30} w={42} n={4} />
      )}
      <rect x={22} y={108} width={18} height={3} rx={1.5} fill={P.night} />
    </g>
  );
}

/** Enveloppe. `alert` : pastille Balise « ! » (mail suspect). `ok` : pastille verte. */
export function Mail({ alert = false, ok = false, ...p }: At & { alert?: boolean; ok?: boolean }) {
  return (
    <g transform={at(p)}>
      <rect x={0} y={0} width={96} height={64} rx={8} fill={P.white} stroke={P.night} strokeWidth={SW} />
      <path d="M4 6 L48 38 L92 6" fill="none" stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      {alert && (
        <g>
          <circle cx={92} cy={4} r={13} fill={P.beacon} stroke={P.night} strokeWidth={SW} />
          <rect x={90.5} y={-4} width={3} height={9} rx={1.5} fill={P.night} />
          <circle cx={92} cy={9.5} r={1.8} fill={P.night} />
        </g>
      )}
      {ok && (
        <g>
          <circle cx={92} cy={4} r={13} fill={P.green} stroke={P.night} strokeWidth={SW} />
          <path d="M86 4 L90.5 8.5 L98 0" fill="none" stroke={P.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

/** Facture : en-tête, lignes, total. `alert` : le bloc « coordonnées bancaires » surligné Balise. */
export function Invoice({ alert = false, ...p }: At & { alert?: boolean }) {
  return (
    <g transform={at(p)}>
      <path d="M0 8 Q0 0 8 0 H70 L90 20 V122 Q90 130 82 130 H8 Q0 130 0 122 Z" fill={P.white} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M70 0 V20 H90" fill={P.skyMid} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <Lines x={12} y={18} w={44} n={1} color={P.skyLine} />
      <Lines x={12} y={38} w={66} n={3} />
      <rect x={10} y={92} width={70} height={24} rx={5} fill={alert ? P.beaconLight : P.sky} stroke={alert ? P.beacon : P.skyLine} strokeWidth={SW} />
      <Lines x={18} y={101} w={46} n={1} color={alert ? P.beacon : P.skyLine} />
    </g>
  );
}

/** Carte bancaire / RIB : une carte avec puce. `alert` (Balise) ou `ok` (vert, certifié). */
export function Rib({ alert = false, ok = false, ...p }: At & { alert?: boolean; ok?: boolean }) {
  const edge = alert ? P.beacon : ok ? P.green : P.night;
  return (
    <g transform={at(p)}>
      <rect x={0} y={0} width={110} height={68} rx={10} fill={P.white} stroke={edge} strokeWidth={alert || ok ? 3 : SW} />
      <rect x={12} y={14} width={20} height={15} rx={3} fill={P.skyLine} />
      <Lines x={12} y={40} w={84} n={2} color={alert ? P.beaconLight : P.skyMid} />
    </g>
  );
}

/** Boutique (façade avec store). La TPE. */
export function Shop({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <rect x={6} y={36} width={128} height={90} rx={4} fill={P.white} stroke={P.night} strokeWidth={SW} />
      <path d="M0 36 L12 8 H128 L140 36 Z" fill={P.blue} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${i * 28} 36 a14 12 0 0 0 28 0`} fill={i % 2 ? P.blue : P.white} stroke={P.night} strokeWidth={SW} />)}
      <rect x={20} y={62} width={44} height={64} rx={3} fill={P.skyMid} stroke={P.night} strokeWidth={SW} />
      <rect x={78} y={62} width={42} height={34} rx={3} fill={P.sky} stroke={P.night} strokeWidth={SW} />
    </g>
  );
}

/** Banque (fronton et colonnes). */
export function Bank({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <path d="M70 0 L140 34 H0 Z" fill={P.night} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <rect x={10} y={34} width={120} height={10} fill={P.white} stroke={P.night} strokeWidth={SW} />
      {[22, 52, 82, 112].map((cx) => <rect key={cx} x={cx - 7} y={44} width={14} height={60} fill={P.white} stroke={P.night} strokeWidth={SW} />)}
      <rect x={4} y={104} width={132} height={14} rx={3} fill={P.skyMid} stroke={P.night} strokeWidth={SW} />
    </g>
  );
}

/** Immeuble de bureaux (cabinet, assureur, grande entreprise). */
export function Office({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <rect x={0} y={0} width={100} height={130} rx={6} fill={P.white} stroke={P.night} strokeWidth={SW} />
      {[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={14 + c * 26} y={14 + r * 26} width={18} height={16} rx={3} fill={r === 0 && c === 1 ? P.blue : P.skyMid} />))}
      <rect x={38} y={112} width={24} height={18} rx={3} fill={P.night} />
    </g>
  );
}

/** Bulle de parole. `tone` : neutre, alerte (Balise) ou vérifié (vert). Texte court, réel (jamais une donnée). */
export function Bubble({ text, tone = "neutral", w = 150, tail = "left", ...p }: At & { text: string; tone?: "neutral" | "alert" | "ok"; w?: number; tail?: "left" | "right" }) {
  const fill = tone === "alert" ? P.beaconLight : tone === "ok" ? P.greenLight : P.white;
  const edge = tone === "alert" ? P.beacon : tone === "ok" ? P.green : P.night;
  const tx = tail === "left" ? 22 : w - 34;
  return (
    <g transform={at(p)}>
      <rect x={0} y={0} width={w} height={44} rx={14} fill={fill} stroke={edge} strokeWidth={SW} />
      <path d={`M${tx} 43 L${tx + 6} 58 L${tx + 14} 43`} fill={fill} stroke={edge} strokeWidth={SW} strokeLinejoin="round" />
      <rect x={tx + 1} y={41} width={12} height={4} fill={fill} />
      <text x={w / 2} y={28} textAnchor="middle" fontFamily="var(--font-display), system-ui, sans-serif" fontWeight={600} fontSize={15} fill={P.night}>{text}</text>
    </g>
  );
}

/** Badge « vérifié » : alvéole verte avec coche (niveau de certification). */
export function Verified({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <polygon points="18,0 36,10 36,32 18,42 0,32 0,10" fill={P.green} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M10 21 L16 27 L27 15" fill="none" stroke={P.white} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** Lien entre deux points : plein (équipé) ou pointillé (relation, en construction). */
export function Link({ from, to, dashed = false, color = P.night }: { from: [number, number]; to: [number, number]; dashed?: boolean; color?: string }) {
  return <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={color} strokeWidth={SW} strokeDasharray={dashed ? "6 6" : undefined} strokeLinecap="round" />;
}

/** Flèche simple entre deux points. */
export function Arrow({ from, to, color = P.night }: { from: [number, number]; to: [number, number]; color?: string }) {
  const [x1, y1] = from; const [x2, y2] = to;
  const a = Math.atan2(y2 - y1, x2 - x1); const h = 9;
  const p1 = [x2 - h * Math.cos(a - 0.5), y2 - h * Math.sin(a - 0.5)]; const p2 = [x2 - h * Math.cos(a + 0.5), y2 - h * Math.sin(a + 0.5)];
  return (
    <g stroke={color} strokeWidth={SW} strokeLinecap="round" fill="none">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <polyline points={`${p1[0]},${p1[1]} ${x2},${y2} ${p2[0]},${p2[1]}`} strokeLinejoin="round" />
    </g>
  );
}
