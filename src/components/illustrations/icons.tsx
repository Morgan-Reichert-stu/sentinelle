/**
 * Registre « icône » du kit : pour les vignettes de petite taille (64 à 96 px de haut).
 * Le compromis entre les anciens pictogrammes au trait (très lisibles) et le kit (plus chaleureux) :
 * - une seule idée, 2 ou 3 formes simples et grandes, aucun détail qui disparaît en petit ;
 * - trait Nuit de 2 px, formes remplies en Ciel (la touche du kit) ;
 * - une seule alvéole pleine, porteuse du sens : bleue (vérifié, Sentinelle) ou orange (attention), avec un signe blanc lisible.
 * Décoratives : le titre et le texte sont toujours juste à côté.
 */
const NIGHT = "#0d2556";
const SKY = "#eef3fd";
const BLUE = "#1a56cf";
const BEACON = "#f08a24";

const line = { fill: "none", stroke: NIGHT, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const shape = { ...line, fill: SKY };

/** Alvéole pleine (rayon r) avec un signe blanc : coche, point d'exclamation ou point d'interrogation. */
export function Cell({ cx, cy, r = 14, tone = "blue", sign = "check", edge = NIGHT }: { cx: number; cy: number; r?: number; tone?: "blue" | "beacon"; sign?: "check" | "alert" | "ask" | "lock"; edge?: string }) {
  const pts = [0, 1, 2, 3, 4, 5].map((i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`; }).join(" ");
  const k = r / 14;
  const w = { fill: "none", stroke: "#fff", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g>
      <polygon points={pts} fill={tone === "blue" ? BLUE : BEACON} stroke={edge} strokeWidth={2} strokeLinejoin="round" />
      {sign === "check" && <path d={`M${cx - 5.5 * k} ${cy}l${4 * k} ${4 * k} ${7.5 * k} ${-8 * k}`} {...w} />}
      {sign === "alert" && <><path d={`M${cx} ${cy - 6 * k}v${7 * k}`} {...w} /><circle cx={cx} cy={cy + 5.5 * k} r={1.5 * k} fill="#fff" /></>}
      {sign === "lock" && <><circle cx={cx} cy={cy - 2.5 * k} r={3.6 * k} fill="#fff" /><path d={`M${cx - 2.6 * k} ${cy}h${5.2 * k}l${1.4 * k} ${7.5 * k}h${-8 * k}z`} fill="#fff" /></>}
      {sign === "ask" && <><path d={`M${cx - 4 * k} ${cy - 3.5 * k}a${4 * k} ${4 * k} 0 1 1 ${5 * k} ${3.8 * k}c${-1 * k} ${0.4 * k} ${-1 * k} ${1.2 * k} ${-1 * k} ${2.6 * k}`} {...w} /><circle cx={cx} cy={cy + 6.5 * k} r={1.5 * k} fill="#fff" /></>}
    </g>
  );
}

const Svg = ({ children, className = "h-16 w-auto" }: { children: React.ReactNode; className?: string }) => (
  <svg viewBox="0 0 120 80" className={className} aria-hidden focusable="false">{children}</svg>
);

/** Une inscription guidée par le SIREN : la fiche se remplit toute seule, l'entreprise est vérifiée. */
export function IconInscription({ className }: { className?: string }) {
  return (
    <Svg className={className}>
      <rect x="8" y="10" width="50" height="62" rx="4" {...shape} />
      <path d="M18 24h30M18 36h30M18 48h30M18 60h18" {...line} />
      <path d="M18 24h14M18 36h20" stroke={BLUE} strokeWidth={4} strokeLinecap="round" />
      <path d="M64 41h14M72 35l6 6-6 6" {...line} />
      <Cell cx={99} cy={41} r={19} />
    </Svg>
  );
}

/** Un verdict, une raison, une action : le mail suspect porte une alvéole orange. */
export function IconVerdict({ className }: { className?: string }) {
  return (
    <Svg className={className}>
      <rect x="8" y="20" width="74" height="50" rx="5" {...shape} />
      <path d="M8 26l37 25 37-25" {...line} />
      <Cell cx={84} cy={22} r={17} tone="beacon" sign="alert" />
    </Svg>
  );
}

/** Le vrai partenaire confirme : vous demandez, il répond ; c'est lui qui est vérifié. */
export function IconConfirme({ className }: { className?: string }) {
  return (
    <Svg className={className}>
      <polygon points="24,22 40,31 40,49 24,58 8,49 8,31" {...shape} />
      <path d="M48 33h28M70 28l6 5-6 5" {...line} />
      <path d="M76 48H48" {...line} strokeDasharray="4 5" />
      <path d="M54 43l-6 5 6 5" {...line} />
      <Cell cx={98} cy={40} r={19} />
    </Svg>
  );
}

/* ---------- Icônes des étapes (accueil, Comment ça marche, Connecteurs) ----------
 * `dark` : sur fond bleu nuit, le trait devient blanc et les formes restent claires (même dessin). */

function inkFor(dark?: boolean) {
  const ink = dark ? "#ffffff" : NIGHT;
  const l = { ...line, stroke: ink };
  const sh = { ...l, fill: dark ? "rgba(255,255,255,0.14)" : SKY };
  return { ink, l, sh };
}

type IconProps = { className?: string; dark?: boolean };

/** Le mail arrive : une flèche entre dans l'enveloppe. */
export function IconMailIn({ className, dark }: IconProps) {
  const { l, sh } = inkFor(dark);
  return (
    <Svg className={className}>
      <path d="M6 40h22M22 34l6 6-6 6" {...l} />
      <rect x="36" y="16" width="76" height="50" rx="5" {...sh} />
      <path d="M36 22l38 26 38-26" {...l} />
    </Svg>
  );
}

/** Les outils observent : une loupe posée sur un document. */
export function IconObserve({ className, dark }: IconProps) {
  const { l, sh } = inkFor(dark);
  return (
    <Svg className={className}>
      <rect x="14" y="12" width="52" height="60" rx="4" {...sh} />
      <path d="M24 26h32M24 38h22M24 50h28" {...l} />
      <path d="M86 52l18 18" {...l} strokeWidth={6} />
      <circle cx="74" cy="40" r="20" {...sh} />
      <circle cx="74" cy="40" r="20" {...l} />
    </Svg>
  );
}

/** Les règles jugent : une balance, toujours la même. */
export function IconJudge({ className, dark }: IconProps) {
  const { l, sh } = inkFor(dark);
  return (
    <Svg className={className}>
      <path d="M60 14v54M44 70h32M22 22h76" {...l} />
      <path d="M22 22l-12 24M22 22l12 24M98 22l-12 24M98 22l12 24" {...l} />
      <path d="M8 46h28a14 10 0 0 1-28 0zM84 46h28a14 10 0 0 1-28 0z" {...sh} />
      <circle cx="60" cy="14" r="5" {...sh} />
    </Svg>
  );
}

/** L'assistant explique : la Sentinelle (alvéole bleue à la serrure) et sa bulle. */
export function IconExplain({ className, dark }: IconProps) {
  const { l, sh, ink } = inkFor(dark);
  return (
    <Svg className={className}>
      <path d="M44 8h62a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6H66l-12 12V50H44a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z" {...sh} />
      <path d="M50 22h44M50 34h30" {...l} />
      <Cell cx={22} cy={56} r={18} sign="lock" edge={ink} />
    </Svg>
  );
}

/** La bonne personne est prévenue : une personne, et l'alvéole orange de l'alerte. */
export function IconNotify({ className, dark }: IconProps) {
  const { sh, ink } = inkFor(dark);
  return (
    <Svg className={className}>
      <circle cx="48" cy="26" r="14" {...sh} />
      <path d="M20 74c0-18 12-28 28-28s28 10 28 28z" {...sh} />
      <Cell cx={92} cy={26} r={18} tone="beacon" sign="alert" edge={ink} />
    </Svg>
  );
}

/** Certification : la grande alvéole bleue cochée. */
export function IconCertified({ className }: IconProps) {
  return (
    <Svg className={className}>
      <path d="M14 40h20M86 40h20" {...line} strokeDasharray="3 5" />
      <Cell cx={60} cy={40} r={30} />
    </Svg>
  );
}

/** L'alerte : quoi faire, pourquoi (alvéole orange et la marche à suivre). */
export function IconAlert({ className }: IconProps) {
  return (
    <Svg className={className}>
      <rect x="44" y="16" width="68" height="48" rx="6" {...shape} />
      <path d="M56 32h44M56 46h28" {...line} />
      <Cell cx={30} cy={40} r={24} tone="beacon" sign="alert" />
    </Svg>
  );
}

/** Votre outil envoie l'information : une fenêtre d'application, une flèche qui sort. */
export function IconSend({ className }: IconProps) {
  return (
    <Svg className={className}>
      <rect x="8" y="12" width="70" height="56" rx="5" {...shape} />
      <path d="M8 26h70" {...line} />
      <path d="M20 40h40M20 52h26" {...line} />
      <path d="M86 40h26M106 34l6 6-6 6" {...line} />
    </Svg>
  );
}

/** Sentinelle la traduit : deux formats différents deviennent une seule fiche. */
export function IconTranslate({ className }: IconProps) {
  return (
    <Svg className={className}>
      <rect x="6" y="12" width="36" height="24" rx="4" {...shape} />
      <polygon points="24,44 38,52 38,68 24,76 10,68 10,52" {...shape} />
      <path d="M48 40h18M60 34l6 6-6 6" {...line} />
      <rect x="74" y="10" width="40" height="60" rx="4" {...shape} />
      <path d="M82 26h24M82 38h24M82 50h16" {...line} />
    </Svg>
  );
}

/** L'alerte arrive dans « À traiter » : le bac, et la fiche orange qui y entre. */
export function IconInbox({ className }: IconProps) {
  return (
    <Svg className={className}>
      <path d="M16 36l12-24h64l12 24v32a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" {...shape} />
      <path d="M16 36h24l6 12h28l6-12h24" {...line} />
      <Cell cx={60} cy={24} r={16} tone="beacon" sign="alert" />
    </Svg>
  );
}
