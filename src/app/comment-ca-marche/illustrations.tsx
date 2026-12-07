import type { ReactNode } from "react";
import { Alveole } from "@/components/site/kit";

/**
 * Illustrations de la page « Comment ça marche » : schémas au trait (1,5 px), alvéoles du logo,
 * une seule touche de couleur par schéma. Ils expliquent, ils ne décorent pas.
 */

const NIGHT = "#0d2556";
const BRAND = "#1a56cf";
const BEACON = "#f08a24";

/** Hexagone « pointe en haut » centré en (cx, cy), de rayon r. */
function hex(cx: number, cy: number, r: number) {
  const w = r * 0.866;
  return `${cx},${cy - r} ${cx + w},${cy - r / 2} ${cx + w},${cy + r / 2} ${cx},${cy + r} ${cx - w},${cy + r / 2} ${cx - w},${cy - r / 2}`;
}

const PARCOURS: { x: number; y: number; label: string; sub: string; top: boolean; icon: ReactNode; accent?: boolean }[] = [
  {
    x: 60, y: 105, top: true, label: "Inscription", sub: "SIREN, mail pro",
    icon: <g><rect x="-11" y="-12" width="22" height="24" rx="1.5" /><path d="M-5 -6h3M2 -6h3M-5 0h3M2 0h3M-3 12v-6h6v6" /></g>,
  },
  {
    x: 160, y: 185, top: false, label: "Certification", sub: "niveaux 1 à 4",
    icon: <g><circle cx="0" cy="0" r="12" /><path d="M-6 0l4 4 8-8" /></g>,
  },
  {
    x: 260, y: 105, top: true, label: "Analyse", sub: "mail, IBAN, habitudes",
    icon: <g><circle cx="-3" cy="-3" r="9" /><path d="M4 4l8 8" /></g>,
  },
  {
    x: 360, y: 185, top: false, label: "Alerte", sub: "quoi faire, pourquoi", accent: true,
    icon: <g><path d="M0 -11v13" /><circle cx="0" cy="9" r="1.2" fill={NIGHT} /></g>,
  },
  {
    x: 460, y: 105, top: true, label: "Confirmation", sub: "le vrai fournisseur",
    icon: <g><path d="M-12 -9h24v15h-12l-6 6v-6h-6z" /><path d="M-5 -2l3 3 6-6" /></g>,
  },
];

/** En-tête : le parcours complet, de l'inscription à la confirmation par le vrai fournisseur. */
export function ParcoursArt() {
  const r = 38;
  const path = PARCOURS.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  return (
    <svg viewBox="0 0 520 300" className="w-[30rem]" fill="none" stroke="#ffffff" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .ccm-reveal { clip-path: inset(0 100% 0 0); animation: ccm-draw 1.6s ease-out .2s forwards; }
          @keyframes ccm-draw { to { clip-path: inset(0 0 0 0); } }
        }
      `}</style>
      <path d={path} className="ccm-reveal" strokeOpacity={0.7} strokeDasharray="4 6" />
      {PARCOURS.map((p) => (
        <g key={p.label}>
          <polygon points={hex(p.x, p.y, r)} fill={p.accent ? BEACON : NIGHT} stroke={p.accent ? BEACON : "#ffffff"} />
          <g transform={`translate(${p.x} ${p.y})`} stroke={p.accent ? NIGHT : "#ffffff"} strokeWidth={p.accent ? 2.5 : 1.5}>{p.icon}</g>
          <text x={p.x} y={p.top ? p.y - r - 30 : p.y + r + 24} textAnchor="middle" fill="#ffffff" stroke="none" fontSize="15" fontWeight="600">{p.label}</text>
          <text x={p.x} y={p.top ? p.y - r - 12 : p.y + r + 42} textAnchor="middle" fill="#c7d7f8" stroke="none" fontSize="12">{p.sub}</text>
        </g>
      ))}
    </svg>
  );
}

/** Version du parcours lisible sur mobile (l'illustration de l'en-tête est cachée sous lg). */
export function ParcoursList() {
  return (
    <ol aria-label="Le parcours, de l'inscription à la confirmation" className="relative space-y-4 before:absolute before:bottom-4 before:left-[1.05rem] before:top-4 before:border-l before:border-dashed before:border-brand-300">
      {PARCOURS.map((p, i) => (
        <li key={p.label} className="relative flex items-center gap-4">
          <Alveole tone={p.accent ? "beacon" : "brand"} className="h-10 w-9 text-sm font-semibold">
            <span className={p.accent ? "text-brand-900" : "text-white"}>{i + 1}</span>
          </Alveole>
          <span>
            <span className="font-semibold text-slate-900">{p.label}</span>
            <span className="text-slate-600"> : {p.sub}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Pictogrammes du schéma « observer, juger, expliquer ». */
function Pictogram({ kind }: { kind: "observe" | "judge" | "explain" }) {
  const filled = kind === "judge";
  const stroke = filled ? "#ffffff" : NIGHT;
  return (
    <svg aria-hidden viewBox="0 0 92 104" className="h-[4.5rem] w-16" fill="none" strokeWidth={1.5 * (92 / 64)} strokeLinecap="round" strokeLinejoin="round">
      <polygon points="46,6 86,29 86,75 46,98 6,75 6,29" fill={filled ? BRAND : "none"} stroke={filled ? BRAND : NIGHT} />
      <g stroke={stroke}>
        {kind === "observe" && (
          <>
            <path d="M22 52c7-11 15-16 24-16s17 5 24 16c-7 11-15 16-24 16s-17-5-24-16z" />
            <circle cx="46" cy="52" r="7" />
          </>
        )}
        {kind === "judge" && (
          <>
            <path d="M46 30v42M36 72h20M26 40h40" />
            <path d="M26 40l-8 16h16zM66 40l-8 16h16z" />
          </>
        )}
        {kind === "explain" && (
          <>
            <path d="M24 34h44v26H44l-10 9v-9H24z" />
            <path d="M32 43h28M32 51h18" />
          </>
        )}
      </g>
    </svg>
  );
}

/** Schéma : les outils observent, les règles jugent, l'assistant explique. Texte en HTML, lisible par tous. */
export function ObserveJudgeExplain() {
  const cols = [
    { kind: "observe" as const, title: "Les outils observent", text: "Ils relèvent des faits : le domaine de l'expéditeur et son âge, le pays de l'IBAN, vos habitudes avec ce fournisseur, ce qu'il a certifié, les signalements connus." },
    { kind: "judge" as const, title: "Les règles jugent", text: "Chaque fait suspect a un poids connu à l'avance. Le même mail donne toujours le même score. Au-dessus de votre seuil, vous êtes alerté." },
    { kind: "explain" as const, title: "L'assistant explique", text: "Il rédige l'explication en français clair. Il ne peut ni baisser le score ni décider seul." },
  ];
  return (
    <div className="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <ol className="grid gap-6 sm:grid-cols-3 sm:gap-4">
        {cols.map((c, i) => (
          <li key={c.kind} className="relative">
            <Pictogram kind={c.kind} />
            {i < cols.length - 1 && (
              <span aria-hidden className="absolute left-[4.75rem] right-1 top-9 hidden items-center sm:flex">
                <span className="h-[1.5px] flex-1 bg-brand-900" />
                <svg viewBox="0 0 8 12" className="-ml-1 h-3 w-2" fill="none" stroke={NIGHT} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 1l5 5-5 5" />
                </svg>
              </span>
            )}
            <h3 className="mt-3 text-lg font-semibold text-slate-900">{c.title}</h3>
            <p className="mt-1.5 text-[15px] leading-relaxed text-slate-700">{c.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
