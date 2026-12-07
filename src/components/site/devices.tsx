import Image from "next/image";
import { Alveole } from "@/components/site/kit";

/**
 * Validation d'une action sensible : l'ordinateur affiche un code à 2 chiffres, la personne le tape sur son
 * téléphone (reproduit l'écran /valider, sans capture de la démo). Statique : une seule animation par page.
 * Le dessin est doublé d'un texte équivalent (aria-label) pour les lecteurs d'écran.
 */
export function Devices() {
  return (
    <div role="img" aria-label="L'ordinateur affiche le code 42. Sur le téléphone, la personne tape 42 pour publier un nouveau RIB : action validée." className="mx-auto flex w-full max-w-md items-center justify-center gap-4 sm:gap-6">
      {/* L'ordinateur : le code à recopier */}
      <div aria-hidden className="w-[44%] max-w-[190px]">
        <div className="rounded-xl border-[1.5px] border-brand-900 bg-white p-3 sm:p-4">
          <p className="text-[11px] font-semibold leading-tight text-slate-900 sm:text-xs">Publier un nouveau RIB</p>
          <p className="mt-1 text-[10px] leading-snug text-slate-600 sm:text-[11px]">Tapez ce code sur votre téléphone</p>
          <p className="mt-3 text-center font-mono text-4xl font-semibold tabular-nums text-brand-900">42</p>
        </div>
        <div className="-mx-3 h-2.5 rounded-b-lg border-[1.5px] border-t-0 border-brand-900 bg-brand-50" />
      </div>

      {/* Le téléphone : proportions réelles, en-tête de l'appli, code saisi */}
      <div aria-hidden className="w-[40%] max-w-[180px]">
        <div className="relative aspect-[9/17] rounded-[1.8rem] bg-brand-900 p-[5px] shadow-[0_24px_48px_-24px_rgba(13,37,86,0.6)]">
          <div className="relative flex h-full flex-col overflow-hidden rounded-[1.5rem] bg-white">
            <div className="absolute left-1/2 top-2 h-[12px] w-[28%] -translate-x-1/2 rounded-full bg-brand-900" />
            <div className="mt-7 flex items-center gap-1.5 border-b border-slate-100 px-3 pb-2">
              <Image src="/brand/sentinelle-mark.svg" alt="" width={14} height={16} className="h-3.5 w-auto" />
              <span className="text-[10px] font-semibold text-slate-900">Sentinelle</span>
            </div>
            <div className="flex flex-1 flex-col items-center px-2.5 pt-4 text-center">
              <Alveole tone="brand" className="h-7 w-6" />
              <p className="mt-2.5 text-[10px] font-semibold leading-tight text-slate-900">Publier un nouveau RIB&nbsp;?</p>
              <div className="mt-3 flex justify-center gap-1.5">
                {["4", "2"].map((d) => (
                  <span key={d} className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-600 font-semibold tabular-nums text-slate-900">{d}</span>
                ))}
              </div>
              <p className="mt-3 w-full rounded-lg bg-verified-bg py-1 text-[10px] font-semibold text-verified">Validé</p>
              <p className="mt-auto pb-3 text-[10px] font-medium text-alert">Ce n&apos;est pas moi</p>
            </div>
            <div className="mx-auto mb-1.5 h-1 w-1/3 rounded-full bg-brand-900" />
          </div>
        </div>
      </div>
    </div>
  );
}
