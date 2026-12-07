import type { ComponentType } from "react";
import { IconExplain, IconJudge, IconMailIn, IconNotify, IconObserve } from "@/components/illustrations/icons";
import { cn } from "@/lib/utils";

/**
 * Le trajet d'une vérification, en cinq étapes, chacune avec son icône (registre « icône » du kit :
 * formes simples remplies, une seule alvéole porteuse du sens, posées sur le fond de la section).
 * Statique : le seul moment animé de la page d'accueil est la boîte de réception.
 * Ce qui est dit ici correspond au code : outils de src/ai/tools, score déterministe (src/ai/scoring.ts),
 * explication par l'assistant, routage des alertes (src/core/team/alert-routing.ts).
 */
const STEPS: { title: string; text: string; Icon: ComponentType<{ className?: string; dark?: boolean }> }[] = [
  { title: "Le mail arrive", text: "Transmis à Sentinelle, en lecture seule. Il ne peut ni envoyer ni supprimer.", Icon: IconMailIn },
  { title: "Les outils observent", text: "Domaine et son âge, authentification, IBAN, habitudes, réseau, annonces légales.", Icon: IconObserve },
  { title: "Les règles jugent", text: "Un score fixe, comparé au seuil de vigilance que vous choisissez.", Icon: IconJudge },
  { title: "L'assistant explique", text: "En français clair, avec l'action à faire. Il ne décide jamais seul.", Icon: IconExplain },
  { title: "La bonne personne est prévenue", text: "Celle qui doit agir. Si elle est absente, son responsable.", Icon: IconNotify },
];

export function HowItWorks({ dark = false }: { dark?: boolean }) {
  return (
    <ol className="grid gap-8 md:grid-cols-5 md:gap-0">
      {STEPS.map((s, i) => (
        <li key={s.title} className="relative flex gap-4 md:flex-col md:items-center md:px-3 md:text-center">
          {i < STEPS.length - 1 && (
            <span aria-hidden className={cn("absolute left-[calc(50%+56px)] right-[calc(-50%+56px)] top-8 hidden h-0.5 md:block", dark ? "bg-brand-300/60" : "bg-brand-200")} />
          )}
          <s.Icon dark={dark} className="h-14 w-auto shrink-0 md:h-16" />
          <div className="min-w-0">
            <h3 className={cn("font-semibold md:mt-4", dark ? "text-white" : "text-slate-900")}>
              <span className={cn("mr-1.5 tabular-nums", dark ? "text-brand-200" : "text-brand-700")}>{i + 1}.</span>
              {s.title}
            </h3>
            <p className={cn("mt-1.5 max-w-[16rem] text-sm leading-relaxed md:mx-auto", dark ? "text-brand-100" : "text-slate-600")}>{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
