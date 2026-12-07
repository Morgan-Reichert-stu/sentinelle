import { Alveole } from "@/components/site/kit";
import { cn } from "@/lib/utils";

/**
 * Le trajet d'une vérification, en cinq étapes (vraie séquence : numérotée dans des alvéoles du logo).
 * Statique : le seul moment animé de la page d'accueil est la boîte de réception.
 * Ce qui est dit ici correspond au code : outils de src/ai/tools, score déterministe (src/ai/scoring.ts),
 * explication par l'assistant, routage des alertes (src/core/team/alert-routing.ts).
 */
const STEPS = [
  { title: "Le mail arrive", text: "Transmis à Sentinelle, en lecture seule. Il ne peut ni envoyer ni supprimer." },
  { title: "Les outils observent", text: "Domaine et son âge, authentification, IBAN, habitudes, réseau, annonces légales." },
  { title: "Les règles jugent", text: "Un score fixe, comparé au seuil de vigilance que vous choisissez." },
  { title: "L'assistant explique", text: "En français clair, avec l'action à faire. Il ne décide jamais seul." },
  { title: "La bonne personne est prévenue", text: "Celle qui doit agir. Si elle est absente, son responsable." },
];

export function HowItWorks({ dark = false }: { dark?: boolean }) {
  return (
    <ol className="grid gap-8 md:grid-cols-5 md:gap-0">
      {STEPS.map((s, i) => (
        <li key={s.title} className="relative flex gap-4 md:flex-col md:items-center md:px-3 md:text-center">
          {i < STEPS.length - 1 && (
            <span aria-hidden className={cn("absolute left-[calc(50%+30px)] right-[calc(-50%+30px)] top-7 hidden h-px md:block", dark ? "bg-brand-300/50" : "bg-brand-200")} />
          )}
          <Alveole tone={i === 0 ? "beacon" : dark ? "brand" : "night"} className="h-14 w-12">
            <span className={cn("text-lg font-semibold tabular-nums", i === 0 ? "text-brand-900" : "text-white")}>{i + 1}</span>
          </Alveole>
          <div className="min-w-0">
            <h3 className={cn("font-semibold md:mt-4", dark ? "text-white" : "text-slate-900")}>
              <span className="sr-only">Étape {i + 1} : </span>
              {s.title}
            </h3>
            <p className={cn("mt-1.5 max-w-[16rem] text-sm leading-relaxed md:mx-auto", dark ? "text-brand-100" : "text-slate-600")}>{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
