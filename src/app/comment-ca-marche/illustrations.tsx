import type { ComponentType } from "react";
import { IconAlert, IconCertified, IconConfirme, IconExplain, IconInscription, IconJudge, IconObserve } from "@/components/illustrations/icons";

/**
 * Illustrations de la page « Comment ça marche », au registre « icône » du kit
 * (formes simples remplies en Ciel, trait Nuit 2 px, une seule alvéole porteuse du sens, sans tuile de fond).
 * Décoratives : chaque icône est accompagnée de son texte.
 */
type Icon = ComponentType<{ className?: string }>;

const PARCOURS: { label: string; sub: string; Icon: Icon }[] = [
  { label: "Inscription", sub: "par votre banque ou cabinet", Icon: IconInscription },
  { label: "Certification", sub: "niveaux 1 à 4", Icon: IconCertified },
  { label: "Analyse", sub: "mail, IBAN, habitudes", Icon: IconObserve },
  { label: "Alerte", sub: "quoi faire, pourquoi", Icon: IconAlert },
  { label: "Confirmation", sub: "le vrai fournisseur", Icon: IconConfirme },
];

/** Le parcours, de l'inscription à la confirmation par le vrai fournisseur : une icône par étape. */
export function ParcoursList() {
  return (
    <ol aria-label="Le parcours, de l'inscription à la confirmation" className="space-y-3">
      {PARCOURS.map((p, i) => (
        <li key={p.label} className="flex items-center gap-4">
          <p.Icon className="h-12 w-auto shrink-0" />
          <span>
            <span className="font-semibold text-slate-900">{i + 1}. {p.label}</span>
            <span className="text-slate-600"> : {p.sub}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Schéma : les outils observent, les règles jugent, l'assistant explique. Texte en HTML, lisible par tous. */
export function ObserveJudgeExplain() {
  const cols: { kind: string; Icon: Icon; title: string; text: string }[] = [
    { kind: "observe", Icon: IconObserve, title: "Les outils observent", text: "Ils relèvent des faits : le domaine de l'expéditeur et son âge, le pays de l'IBAN, vos habitudes avec ce fournisseur, ce qu'il a certifié, les signalements connus." },
    { kind: "judge", Icon: IconJudge, title: "Les règles jugent", text: "Chaque fait suspect a un poids connu à l'avance. Le même mail donne toujours le même score. Au-dessus de votre seuil, vous êtes alerté." },
    { kind: "explain", Icon: IconExplain, title: "L'assistant explique", text: "Il rédige l'explication en français clair. Il ne peut ni baisser le score ni décider seul." },
  ];
  return (
    <div className="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <ol className="grid gap-6 sm:grid-cols-3 sm:gap-4">
        {cols.map((c, i) => (
          <li key={c.kind} className="relative">
            <c.Icon className="h-16 w-auto" />
            {i < cols.length - 1 && (
              <span aria-hidden className="absolute left-[7rem] right-1 top-8 hidden items-center sm:flex">
                <span className="h-0.5 flex-1 rounded-full bg-brand-900" />
                <svg viewBox="0 0 8 12" className="-ml-1 h-3 w-2" fill="none" stroke="#0d2556" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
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
