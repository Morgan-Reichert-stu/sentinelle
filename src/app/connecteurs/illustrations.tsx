import type { ReactNode } from "react";
import { Alveole } from "@/components/site/kit";

/**
 * Illustrations de la page « Connecteurs » : le trajet d'une information, de votre outil jusqu'à « À traiter ».
 * Au trait (1,5 px), alvéoles du logo, une seule touche Balise (le point qui demande l'attention).
 */

const NIGHT = "#0d2556";
const BEACON = "#f08a24";

function hex(cx: number, cy: number, r: number) {
  const w = r * 0.866;
  return `${cx},${cy - r} ${cx + w},${cy - r / 2} ${cx + w},${cy + r / 2} ${cx},${cy + r} ${cx - w},${cy + r / 2} ${cx - w},${cy - r / 2}`;
}

function Arrow({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return (
    <g strokeOpacity={0.75}>
      <path d={`M${x1} ${y}H${x2}`} strokeDasharray="4 5" />
      <path d={`M${x2 - 6} ${y - 6}l6 6-6 6`} />
    </g>
  );
}

function Label({ x, title, sub }: { x: number; title: string; sub: string }) {
  return (
    <g stroke="none">
      <text x={x} y={222} textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="600">{title}</text>
      <text x={x} y={241} textAnchor="middle" fill="#c7d7f8" fontSize="12">{sub}</text>
    </g>
  );
}

/** En-tête : votre outil → format commun → analyse → alerte dans « À traiter ». */
export function TrajetArt() {
  const y = 130;
  return (
    <svg viewBox="0 0 520 280" className="w-[30rem]" fill="none" stroke="#ffffff" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      {/* Vos outils : trois fenêtres empilées (comptabilité, CRM, RH) */}
      <g>
        <rect x="26" y="86" width="72" height="52" rx="6" strokeOpacity={0.5} />
        <rect x="36" y="98" width="72" height="52" rx="6" fill={NIGHT} strokeOpacity={0.75} />
        <rect x="46" y="110" width="72" height="52" rx="6" fill={NIGHT} />
        <path d="M46 122h72" />
        <circle cx="53" cy="116" r="1.4" fill="#ffffff" stroke="none" />
        <circle cx="59" cy="116" r="1.4" fill="#ffffff" stroke="none" />
        <path d="M56 134h36M56 143h24M56 152h30" strokeOpacity={0.8} />
      </g>
      <Label x={72} title="Vos outils" sub="compta, CRM, RH" />
      <Arrow x1={128} x2={166} y={y} />

      {/* Format commun */}
      <polygon points={hex(208, y, 40)} fill={NIGHT} />
      <path d={`M200 ${y - 14}c-6 0-6 4-6 8s0 6-5 6c5 0 5 2 5 6s0 8 6 8M216 ${y - 14}c6 0 6 4 6 8s0 6 5 6c-5 0-5 2-5 6s0 8-6 8`} />
      <Label x={208} title="Format commun" sub="une seule fiche" />
      <Arrow x1={252} x2={290} y={y} />

      {/* Analyse */}
      <polygon points={hex(332, y, 40)} fill={NIGHT} />
      <circle cx={328} cy={y - 4} r={11} />
      <path d={`M336 ${y + 4}l10 10`} />
      <Label x={332} title="Analyse" sub="dès réception" />
      <Arrow x1={376} x2={414} y={y} />

      {/* À traiter : un bac, et l'alerte qui arrive (la seule touche Balise) */}
      <g>
        <path d={`M424 ${y - 8}l10-24h56l10 24v30h-76z`} fill={NIGHT} />
        <path d={`M424 ${y - 8}h22l4 10h24l4-10h22`} />
        <polygon points={hex(462, y - 46, 14)} fill={BEACON} stroke={BEACON} />
        <path d={`M462 ${y - 53}v8`} stroke={NIGHT} strokeWidth={2.5} />
        <circle cx={462} cy={y - 40} r={1.2} fill={NIGHT} stroke={NIGHT} />
      </g>
      <Label x={462} title="À traiter" sub="en cas de doute" />
    </svg>
  );
}

const STEPS: { title: string; text: string; icon: ReactNode; accent?: boolean }[] = [
  { title: "Votre outil envoie l'information", text: "Un nouvel IBAN saisi, une facture reçue, une arrivée dans l'équipe.", icon: <path d="M5 7h14v10H5zM5 10h14" /> },
  { title: "Sentinelle la traduit", text: "Tout est remis dans un format commun et contrôlé avant d'entrer.", icon: <path d="M9 6c-3 0-3 2-3 4s0 2-2 2c2 0 2 0 2 2s0 4 3 4M15 6c3 0 3 2 3 4s0 2 2 2c-2 0-2 0-2 2s0 4-3 4" /> },
  { title: "Les règles l'analysent", text: "Les mêmes que pour un mail : IBAN certifié, habitudes, réseau.", icon: <><circle cx="11" cy="11" r="5" /><path d="M15 15l4 4" /></> },
  { title: "L'alerte arrive dans « À traiter »", text: "Avec l'action à faire. Si tout est normal, rien ne vous dérange.", icon: <path d="M12 7v6M12 16.5v.5" />, accent: true },
];

/** Le même trajet, en texte, visible à toutes les tailles d'écran (l'en-tête cache son schéma sous lg). */
export function TrajetSteps() {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((s, i) => (
        <li key={s.title} className="relative rounded-2xl border border-slate-200 bg-white p-5">
          <span className="flex items-center gap-3">
            <Alveole tone={s.accent ? "beacon" : "brand"} className="h-12 w-11">
              <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke={s.accent ? NIGHT : "#ffffff"} strokeWidth={s.accent ? 2.25 : 1.5} strokeLinecap="round" strokeLinejoin="round">{s.icon}</svg>
            </Alveole>
            <span className="text-sm font-semibold text-slate-600">Étape {i + 1}</span>
          </span>
          <h3 className="mt-3 text-balance text-lg font-semibold text-slate-900">{s.title}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-slate-700">{s.text}</p>
        </li>
      ))}
    </ol>
  );
}
