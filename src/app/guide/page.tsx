import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GuideFooterCta, GuideHeader } from "@/components/guide/learn-more-link";
import { getSituation } from "@/core/guide/situations";
import { GuideSearch } from "./guide-search";

export const metadata: Metadata = {
  title: "Que faire si… ?",
  description: "Faux RIB, faux dirigeant, faux lien, faux conseiller : les bons réflexes, étape par étape, pour les TPE et PME.",
};

/**
 * GUIDE PUBLIC « QUE FAIRE SI… ? » (sans connexion, aucune donnée de session), format document.
 * Contenu : src/core/guide/situations.ts. Les alertes y renvoient (« En savoir plus »).
 */
export default function GuidePage() {
  const paid = getSituation("deja-paye")!;

  return (
    <div className="min-h-screen bg-white">
      <GuideHeader />

      <main className="mx-auto max-w-2xl px-5 pb-20 pt-10 sm:px-6 sm:pt-14">
        <header className="border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-[34px]">Que faire si… ?</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600">
            Un mail inhabituel, un RIB qui change, un appel « de la banque » : pour chaque situation, comment la reconnaître et quoi faire, étape par étape.
          </p>
        </header>

        {/* Urgence */}
        <aside className="mt-8 border-l-4 border-red-600 bg-red-50/60 py-4 pl-5 pr-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-red-700">Urgence</p>
          <Link href={`/guide/${paid.slug}`} className="group mt-1 flex items-center justify-between gap-4">
            <span>
              <span className="block text-base font-semibold text-slate-900 group-hover:underline">J&apos;ai déjà payé un fraudeur</span>
              <span className="block text-sm text-slate-700">Chaque heure compte : les gestes à faire maintenant.</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-red-700" aria-hidden />
          </Link>
        </aside>

        <div className="mt-10">
          <GuideSearch />
        </div>

        {/* Réflexes */}
        <section aria-labelledby="golden-title" className="mt-12">
          <h2 id="golden-title" className="text-xl font-semibold text-slate-900">Trois réflexes qui évitent presque tout</h2>
          <ol className="mt-4 space-y-4">
            {[
              { title: "Ralentir", text: "L'urgence est l'arme de l'escroc : une vraie demande supporte une vérification." },
              { title: "Rappeler", text: "Sur le numéro que vous connaissez déjà, jamais celui donné dans le message." },
              { title: "En parler", text: "Un collègue ou votre expert-comptable repère souvent ce qu'on ne voit plus." },
            ].map((r, i) => (
              <li key={r.title} className="flex gap-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-300 text-sm font-semibold text-slate-700">{i + 1}</span>
                <p className="pt-0.5 text-[15px] leading-relaxed text-slate-600"><span className="font-semibold text-slate-900">{r.title}.</span> {r.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-14">
          <GuideFooterCta />
        </div>
      </main>
    </div>
  );
}
