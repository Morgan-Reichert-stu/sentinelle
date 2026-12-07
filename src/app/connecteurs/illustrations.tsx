import type { ComponentType } from "react";
import { IconInbox, IconJudge, IconSend, IconTranslate } from "@/components/illustrations/icons";

/**
 * Le trajet d'une information, de votre outil jusqu'à « À traiter », au registre « icône » du kit
 * (formes simples, une seule alvéole porteuse du sens ; l'orange seulement pour l'alerte qui arrive).
 * Décoratives : le texte de chaque étape est à côté.
 */
const STEPS: { title: string; text: string; Icon: ComponentType<{ className?: string }> }[] = [
  { title: "Votre outil envoie l'information", text: "Un nouvel IBAN saisi, une facture reçue, une arrivée dans l'équipe.", Icon: IconSend },
  { title: "Sentinelle la traduit", text: "Tout est remis dans un format commun et contrôlé avant d'entrer.", Icon: IconTranslate },
  { title: "Les règles l'analysent", text: "Les mêmes que pour un mail : IBAN certifié, habitudes, réseau.", Icon: IconJudge },
  { title: "L'alerte arrive dans « À traiter »", text: "Avec l'action à faire. Si tout est normal, rien ne vous dérange.", Icon: IconInbox },
];

/** Le même trajet, en texte, visible à toutes les tailles d'écran. */
export function TrajetSteps() {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((s, i) => (
        <li key={s.title} className="relative rounded-2xl border border-slate-200 bg-white p-5">
          <span className="flex items-center gap-3">
            <s.Icon className="h-14 w-auto shrink-0" />
            <span className="text-sm font-semibold text-slate-600">Étape {i + 1}</span>
          </span>
          <h3 className="mt-3 text-balance text-lg font-semibold text-slate-900">{s.title}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-slate-700">{s.text}</p>
        </li>
      ))}
    </ol>
  );
}
