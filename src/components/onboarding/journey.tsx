import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * LE PARCOURS D'INSCRIPTION EN 6 ÉTAPES, le même sur les deux pages :
 * 1 à 3 à la création de l'espace (/signup), 4 à 6 à la vérification du compte (/inscription/verification).
 * Accessible : liste ordonnée, étape en cours marquée par aria-current, état de chaque étape lu par les lecteurs d'écran.
 */
export const JOURNEY = ["Entreprise", "Vous", "Adresse mail", "Identité", "Lien avec l'entreprise", "Téléphone"] as const;
export type JourneyState = "done" | "current" | "todo";

const STATE_TEXT: Record<JourneyState, string> = { done: "terminée", current: "en cours", todo: "à venir" };

export function Journey({ states, onGo }: { states: JourneyState[]; onGo?: (i: number) => void }) {
  const current = Math.max(0, states.indexOf("current"));
  const done = states.filter((s) => s === "done").length;
  return (
    <nav aria-label="Progression de l'inscription" className="mb-8">
      {/* Mobile : texte et barre */}
      <div className="sm:hidden">
        <p className="text-sm text-slate-700">
          {done === JOURNEY.length
            ? <span className="font-semibold text-slate-900">Les {JOURNEY.length} étapes sont terminées</span>
            : <><span className="font-semibold text-slate-900">Étape {current + 1} sur {JOURNEY.length}</span> · {JOURNEY[current]}</>}
        </p>
        <div className="mt-2 flex gap-1" aria-hidden>
          {states.map((s, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", s === "done" ? "bg-emerald-600" : s === "current" ? "bg-brand-700" : "bg-slate-200")} />)}
        </div>
        <p className="sr-only">{done} étape{done > 1 ? "s" : ""} terminée{done > 1 ? "s" : ""} sur {JOURNEY.length}.</p>
      </div>

      {/* Écrans plus larges : les 6 étapes nommées, en deux temps */}
      <div className="hidden sm:block">
        <div className="mb-2 grid grid-cols-2 gap-4 text-xs font-semibold uppercase tracking-wide text-slate-600" aria-hidden>
          <span>Créer l&apos;espace</span>
          <span>Vérifier le compte</span>
        </div>
        <ol className="grid grid-cols-6 gap-2">
          {JOURNEY.map((label, i) => {
            const s = states[i] ?? "todo";
            const canGo = !!onGo && s === "done";
            const content = (
              <>
                <span aria-hidden className={cn("block h-1.5 rounded-full", s === "done" ? "bg-emerald-600" : s === "current" ? "bg-brand-700" : "bg-slate-200")} />
                <span className={cn("mt-2 flex items-start gap-1.5 text-xs leading-snug", s === "current" ? "font-semibold text-slate-900" : s === "done" ? "text-slate-700" : "text-slate-600")}>
                  <span aria-hidden className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold", s === "done" ? "bg-emerald-600 text-white" : s === "current" ? "bg-brand-700 text-white" : "bg-slate-200 text-slate-700")}>
                    {s === "done" ? <Check className="h-3 w-3" /> : i + 1}
                  </span>
                  <span>{label}<span className="sr-only"> : étape {i + 1}, {STATE_TEXT[s]}{canGo ? " (modifier)" : ""}</span></span>
                </span>
              </>
            );
            return (
              <li key={label} aria-current={s === "current" ? "step" : undefined}>
                {canGo ? (
                  <button type="button" onClick={() => onGo(i)} className="block w-full rounded-md text-left hover:[&>span:last-child]:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                    {content}
                  </button>
                ) : content}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
