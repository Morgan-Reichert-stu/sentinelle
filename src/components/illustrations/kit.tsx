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

/**
 * Sur un fond bleu nuit (en-tête de page `bg-brand-900`) : les aplats et textes Nuit deviennent blancs, les traits libres
 * (flèches, liens, classe `kit-line`) aussi ; les contours des objets clairs restent Nuit (le détail intérieur reste lisible) ;
 * les textes posés dans une forme claire (bulle, pièce, pastille) gardent le Nuit (classe `kit-keep`).
 */
const DARK_CSS = `.bg-brand-900 .kit-scene .kit-line{stroke:#fff}.bg-brand-900 .kit-scene [fill="${"#0d2556"}"]{fill:#fff}.bg-brand-900 .kit-scene .kit-keep{fill:#0d2556}`;

/** Le cadre d'une scène : aucun fond (le dessin se pose directement sur la page), titre et description accessibles. */
export function Scene({ w, h, title, desc, children, className, bg = false }: { w: number; h: number; title: string; desc: string; children: ReactNode; className?: string; bg?: boolean }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" className={className ? `kit-scene ${className}` : "kit-scene"} xmlns="http://www.w3.org/2000/svg">
      <title>{title}</title>
      <desc>{desc}</desc>
      <style>{DARK_CSS}</style>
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
export function Lines({ x, y, w, n = 3, color = P.skyMid, gap = 10 }: { x: number; y: number; w: number; n?: number; color?: string; gap?: number }) {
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

/**
 * Téléphone. `code` : deux cases de code saisies (validation sur le téléphone).
 * `screen` : « sms » (deux bulles de message), « call » (appel entrant) ou « code6 » (code à 6 chiffres) ; sinon des lignes.
 */
export function Phone({ code = false, ok = false, screen = "lines", ...p }: At & { code?: boolean; ok?: boolean; screen?: "lines" | "sms" | "call" | "code6" }) {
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
      ) : screen === "code6" ? (
        <g>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect x={7 + (i % 3) * 17} y={36 + Math.floor(i / 3) * 22} width={14} height={18} rx={4} fill={P.white} stroke={P.blue} strokeWidth={1.5} />
              <circle cx={14 + (i % 3) * 17} cy={45 + Math.floor(i / 3) * 22} r={2.5} fill={P.night} />
            </g>
          ))}
        </g>
      ) : screen === "sms" ? (
        <g>
          <rect x={7} y={24} width={40} height={30} rx={8} fill={P.skyMid} stroke={P.night} strokeWidth={1.5} />
          <Lines x={12} y={31} w={28} n={2} color={P.white} gap={9} />
          <rect x={16} y={62} width={39} height={22} rx={8} fill={P.blue} stroke={P.night} strokeWidth={1.5} />
          <rect x={22} y={70} width={24} height={5} rx={2.5} fill={P.white} />
        </g>
      ) : screen === "call" ? (
        <g>
          <circle cx={31} cy={38} r={13} fill={P.skyMid} stroke={P.night} strokeWidth={1.5} />
          <rect x={14} y={58} width={34} height={5} rx={2.5} fill={P.skyLine} />
          <circle cx={31} cy={88} r={10} fill={P.blue} stroke={P.night} strokeWidth={1.5} />
          <path d="M26.5 85.5 Q27 92 34 92.5 L35.5 90.5 L33 88.6 L31.6 89.6 Q29.4 88.6 28.6 86.6 L29.6 85.2 L27.8 82.8 Z" fill={P.white} />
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

/** Bulle de parole. `tone` : neutre, alerte (Balise) ou vérifié (vert). Texte court, réel (jamais une donnée) ; texte vide = lignes factices. */
export function Bubble({ text, tone = "neutral", w = 150, tail = "left", ...p }: At & { text: string; tone?: "neutral" | "alert" | "ok"; w?: number; tail?: "left" | "right" }) {
  const fill = tone === "alert" ? P.beaconLight : tone === "ok" ? P.greenLight : P.white;
  const edge = tone === "alert" ? P.beacon : tone === "ok" ? P.green : P.night;
  const tx = tail === "left" ? 22 : w - 34;
  return (
    <g transform={at(p)}>
      <rect x={0} y={0} width={w} height={44} rx={14} fill={fill} stroke={edge} strokeWidth={SW} />
      <path d={`M${tx} 43 L${tx + 6} 58 L${tx + 14} 43`} fill={fill} stroke={edge} strokeWidth={SW} strokeLinejoin="round" />
      <rect x={tx + 1} y={41} width={12} height={4} fill={fill} />
      {text ? (
        <text className="kit-keep" x={w / 2} y={28} textAnchor="middle" fontFamily="var(--font-display), system-ui, sans-serif" fontWeight={600} fontSize={15} fill={P.night}>{text}</text>
      ) : (
        <Lines x={16} y={12} w={w - 32} n={2} color={tone === "alert" ? P.beacon : tone === "ok" ? P.green : P.skyLine} gap={12} />
      )}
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
  return <line className={color === P.night ? "kit-line" : undefined} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={color} strokeWidth={SW} strokeDasharray={dashed ? "6 6" : undefined} strokeLinecap="round" />;
}

/** Flèche simple entre deux points. */
export function Arrow({ from, to, color = P.night }: { from: [number, number]; to: [number, number]; color?: string }) {
  const [x1, y1] = from; const [x2, y2] = to;
  const a = Math.atan2(y2 - y1, x2 - x1); const h = 9;
  const p1 = [x2 - h * Math.cos(a - 0.5), y2 - h * Math.sin(a - 0.5)]; const p2 = [x2 - h * Math.cos(a + 0.5), y2 - h * Math.sin(a + 0.5)];
  return (
    <g className={color === P.night ? "kit-line" : undefined} stroke={color} strokeWidth={SW} strokeLinecap="round" fill="none">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <polyline points={`${p1[0]},${p1[1]} ${x2},${y2} ${p2[0]},${p2[1]}`} strokeLinejoin="round" />
    </g>
  );
}

/* ---------- Objets ajoutés pour les schémas explicatifs ---------- */

/** Cadre d'un dessin purement décoratif (le texte équivalent est à côté) : aria-hidden, sans fond par défaut. */
export function Deco({ w, h, className, children, bg = false }: { w: number; h: number; className?: string; children: ReactNode; bg?: boolean }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className ? `kit-scene ${className}` : "kit-scene"} aria-hidden focusable="false" xmlns="http://www.w3.org/2000/svg">
      {bg && <rect width={w} height={h} rx={Math.min(20, w / 8)} fill={P.sky} />}
      {children}
    </svg>
  );
}

/** Texte court d'un schéma (13 à 16 px, Nuit, police des titres). */
export function Label({ x, y, children, size = 15, anchor = "middle", weight = 600, color = P.night }: { x: number; y: number; children: ReactNode; size?: number; anchor?: "start" | "middle" | "end"; weight?: number; color?: string }) {
  return <text x={x} y={y} textAnchor={anchor} fontFamily="var(--font-display), system-ui, sans-serif" fontWeight={weight} fontSize={size} fill={color}>{children}</text>;
}

/** Pastille d'étape : alvéole numérotée (36 × 42). `tone` beacon = ce qui demande l'attention (chiffre Nuit). */
export function NumberCell({ n, tone = "night", ...p }: At & { n: number | string; tone?: "night" | "blue" | "beacon" | "white" }) {
  const fill = tone === "night" ? P.night : tone === "blue" ? P.blue : tone === "beacon" ? P.beacon : P.white;
  const ink = tone === "night" || tone === "blue" ? P.white : P.night;
  return (
    <g transform={at(p)}>
      <polygon points="18,0 36,10 36,32 18,42 0,32 0,10" fill={fill} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <text className="kit-keep" x={18} y={27} textAnchor="middle" fontFamily="var(--font-display), system-ui, sans-serif" fontWeight={700} fontSize={17} fill={ink}>{n}</text>
    </g>
  );
}

/** Loupe (80 × 80) : les outils observent. */
export function Magnifier({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <line x1={50} y1={50} x2={72} y2={72} stroke={P.night} strokeWidth={11} strokeLinecap="round" />
      <circle cx={32} cy={32} r={27} fill={P.blue} stroke={P.night} strokeWidth={SW} />
      <circle cx={32} cy={32} r={18} fill={P.sky} stroke={P.night} strokeWidth={SW} />
      <path d="M22 28 Q24 21 31 20" fill="none" stroke={P.white} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** Balance (120 × 100) : les règles jugent, toujours de la même façon. */
export function Scale({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <rect x={38} y={88} width={44} height={11} rx={5} fill={P.skyMid} stroke={P.night} strokeWidth={SW} />
      <rect x={56} y={18} width={8} height={72} rx={3} fill={P.night} />
      <rect x={8} y={20} width={104} height={7} rx={3.5} fill={P.night} />
      <circle cx={60} cy={16} r={8} fill={P.blue} stroke={P.night} strokeWidth={SW} />
      <path d="M16 26 L4 58 M16 26 L28 58 M104 26 L92 58 M104 26 L116 58" stroke={P.night} strokeWidth={1.5} />
      <path d="M1 58 H31 Q31 74 16 74 Q1 74 1 58 Z" fill={P.white} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M89 58 H119 Q119 74 104 74 Q89 74 89 58 Z" fill={P.white} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
    </g>
  );
}

/** Cloche (70 × 80) : on alerte. `alert` : la cloche en Balise (une touche par scène). */
export function Bell({ alert = false, ...p }: At & { alert?: boolean }) {
  return (
    <g transform={at(p)}>
      <rect x={30} y={0} width={10} height={10} rx={5} fill={P.night} />
      <circle cx={35} cy={68} r={8} fill={P.night} />
      <path d="M35 6 Q13 8 12 34 L12 50 L4 62 H66 L58 50 L58 34 Q57 8 35 6 Z" fill={alert ? P.beacon : P.white} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M22 30 Q23 20 31 17" fill="none" stroke={alert ? P.beaconLight : P.skyMid} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** Cadenas (70 × 86) : votre espace, fermé. */
export function Padlock({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <path d="M17 40 V25 Q17 5 35 5 Q53 5 53 25 V40" fill="none" stroke={P.night} strokeWidth={9} strokeLinecap="round" />
      <path d="M17 40 V25 Q17 5 35 5 Q53 5 53 25 V40" fill="none" stroke={P.skyMid} strokeWidth={4} strokeLinecap="round" />
      <rect x={3} y={36} width={64} height={48} rx={10} fill={P.blue} stroke={P.night} strokeWidth={SW} />
      <circle cx={35} cy={54} r={7} fill={P.white} />
      <path d="M31 58 H39 L41 72 H29 Z" fill={P.white} />
    </g>
  );
}

/** Bouclier (80 × 96). `ok` : coche blanche (protégé). */
export function Shield({ ok = false, ...p }: At & { ok?: boolean }) {
  return (
    <g transform={at(p)}>
      <path d="M40 3 L75 15 V44 Q75 76 40 93 Q5 76 5 44 V15 Z" fill={P.blue} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M40 14 L64 22 V44 Q64 67 40 80 Z" fill={P.blueMid} />
      {ok && <path d="M25 47 L36 58 L56 36" fill="none" stroke={P.white} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

/** Dossier presque vide (100 × 78) : on garde le moins de données possible. */
export function Folder({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <path d="M2 10 Q2 2 10 2 H36 L46 12 H90 Q98 12 98 20 V68 Q98 76 90 76 H10 Q2 76 2 68 Z" fill={P.skyMid} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <rect x={16} y={14} width={60} height={34} rx={4} fill={P.white} stroke={P.night} strokeWidth={SW} />
      <rect x={24} y={22} width={30} height={5} rx={2.5} fill={P.skyLine} />
      <path d="M2 30 Q2 26 6 26 H94 Q98 26 98 30 V68 Q98 76 90 76 H10 Q2 76 2 68 Z" fill={P.white} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
    </g>
  );
}

/** Bac « À traiter » (120 × 86). `alert` : une fiche Balise y arrive. */
export function Tray({ alert = false, ...p }: At & { alert?: boolean }) {
  return (
    <g transform={at(p)}>
      <path d="M10 32 L24 6 H96 L110 32 V78 Q110 84 104 84 H16 Q10 84 10 78 Z" fill={P.white} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <rect x={34} y={alert ? 0 : 14} width={52} height={34} rx={5} fill={alert ? P.beaconLight : P.sky} stroke={alert ? P.beacon : P.night} strokeWidth={SW} />
      {alert && <rect x={44} y={10} width={32} height={5} rx={2.5} fill={P.beacon} />}
      <path d="M10 32 H38 L45 48 H75 L82 32 H110 V78 Q110 84 104 84 H16 Q10 84 10 78 Z" fill={P.skyMid} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
    </g>
  );
}

/** Chronomètre (70 × 82) : l'urgence. */
export function Timer({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <rect x={27} y={0} width={16} height={10} rx={3} fill={P.night} />
      <rect x={52} y={14} width={12} height={8} rx={3} fill={P.night} transform="rotate(40 58 18)" />
      <circle cx={35} cy={46} r={31} fill={P.white} stroke={P.night} strokeWidth={SW} />
      <path d="M35 46 L35 21 A25 25 0 0 1 59 52 Z" fill={P.skyLine} />
      <path d="M35 46 L35 26 M35 46 L48 54" stroke={P.night} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={35} cy={46} r={4} fill={P.night} />
    </g>
  );
}

/** Pièce (70 × 70) portant un texte court (« 0 € »). */
export function Coin({ text, ...p }: At & { text: string }) {
  return (
    <g transform={at(p)}>
      <circle cx={35} cy={35} r={33} fill={P.skyMid} stroke={P.night} strokeWidth={SW} />
      <circle cx={35} cy={35} r={25} fill={P.white} stroke={P.night} strokeWidth={1.5} />
      <text className="kit-keep" x={35} y={42} textAnchor="middle" fontFamily="var(--font-display), system-ui, sans-serif" fontWeight={700} fontSize={19} fill={P.night}>{text}</text>
    </g>
  );
}

/** Fenêtre de navigateur (220 × 160). `alert` : la barre d'adresse surlignée Balise (faux site). */
export function Browser({ alert = false, ...p }: At & { alert?: boolean }) {
  return (
    <g transform={at(p)}>
      <rect x={0} y={0} width={220} height={160} rx={12} fill={P.white} stroke={P.night} strokeWidth={SW} />
      <path d="M0 12 Q0 0 12 0 H208 Q220 0 220 12 V34 H0 Z" fill={P.skyMid} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      {[16, 30, 44].map((cx) => <circle key={cx} cx={cx} cy={17} r={4} fill={P.night} />)}
      <rect x={60} y={8} width={148} height={18} rx={9} fill={alert ? P.beaconLight : P.white} stroke={alert ? P.beacon : P.night} strokeWidth={SW} />
      <rect x={72} y={15} width={70} height={4} rx={2} fill={alert ? P.beacon : P.skyLine} />
      <Lines x={18} y={52} w={130} n={2} color={P.skyLine} gap={12} />
      <rect x={18} y={84} width={184} height={30} rx={6} fill={P.sky} stroke={P.skyLine} strokeWidth={1.5} />
      <rect x={18} y={126} width={78} height={22} rx={11} fill={P.blue} stroke={P.night} strokeWidth={SW} />
    </g>
  );
}

/** Mail ouvert (200 × 236) : expéditeur, objet, texte, pièce jointe. Aucune donnée lisible. */
export function Message({ ...p }: At) {
  return (
    <g transform={at(p)}>
      <rect x={0} y={0} width={200} height={236} rx={12} fill={P.white} stroke={P.night} strokeWidth={SW} />
      <path d="M0 12 Q0 0 12 0 H188 Q200 0 200 12 V58 H0 Z" fill={P.sky} stroke={P.night} strokeWidth={SW} strokeLinejoin="round" />
      <circle cx={26} cy={29} r={13} fill={P.skyMid} stroke={P.night} strokeWidth={1.5} />
      <rect x={48} y={20} width={96} height={6} rx={3} fill={P.skyLine} />
      <rect x={48} y={33} width={62} height={5} rx={2.5} fill={P.skyMid} />
      <rect x={16} y={74} width={128} height={7} rx={3.5} fill={P.skyLine} />
      <Lines x={16} y={96} w={168} n={4} gap={14} />
      <Lines x={16} y={160} w={150} n={2} gap={14} />
      <rect x={16} y={198} width={80} height={24} rx={6} fill={P.sky} stroke={P.night} strokeWidth={1.5} />
      <rect x={24} y={207} width={40} height={5} rx={2.5} fill={P.skyLine} />
    </g>
  );
}
