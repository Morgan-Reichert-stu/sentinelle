import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Siren } from "lucide-react";
import { GuideFooterCta, GuideHeader } from "@/components/guide/learn-more-link";
import { getSituation } from "@/core/guide/situations";
import { GuideSearch } from "./guide-search";

export const metadata: Metadata = {
  title: "Que faire si… ?",
  description: "Faux RIB, faux patron, faux lien, faux conseiller : les bons réflexes en quelques étapes simples, pour les TPE et PME.",
};

/**
 * GUIDE PUBLIC « QUE FAIRE SI… ? » (sans connexion, aucune donnée de session).
 * Contenu : src/core/guide/situations.ts. Les alertes y renvoient (« En savoir plus »).
 */
export default function GuidePage() {
  const paid = getSituation("deja-paye")!;

  return (
    <div className="min-h-screen bg-surface-2/60">
      <GuideHeader />

      <main className="mx-auto max-w-5xl space-y-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        {/* Titre */}
        <section className="enter text-center">
          <p className="text-5xl sm:text-6xl" aria-hidden>
            🛟
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">Que faire si… ?</h1>
          <p className="mx-auto mt-3 max-w-xl text-lg text-slate-600">
            Un mail bizarre, un RIB qui change, un appel « de la banque » ? <strong className="text-slate-800">Les bons réflexes, en 3 minutes.</strong>
          </p>
        </section>

        {/* Urgence : déjà payé */}
        <section aria-labelledby="urgent-title" className="pop">
          <Link
            href={`/guide/${paid.slug}`}
            className="group flex flex-col gap-4 rounded-3xl bg-red-600 p-6 text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-300 sm:flex-row sm:items-center sm:p-7"
          >
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-red-600">
              <Siren className="h-8 w-8" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-semibold uppercase tracking-wide text-red-100">Urgence</span>
              <span id="urgent-title" className="mt-0.5 block text-2xl font-extrabold leading-tight sm:text-3xl">
                J&apos;ai déjà payé un fraudeur
              </span>
              <span className="mt-1 block text-base text-red-50">Chaque heure compte. Les 5 gestes à faire maintenant.</span>
            </span>
            <span className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-base font-bold text-red-700 transition group-hover:gap-3">
              Que faire <ArrowRight className="h-5 w-5" aria-hidden />
            </span>
          </Link>
        </section>

        {/* Recherche + grille */}
        <GuideSearch />

        {/* Bons réflexes universels */}
        <section aria-labelledby="golden-title" className="rounded-3xl bg-white p-6 ring-1 ring-slate-200 sm:p-8">
          <h2 id="golden-title" className="text-2xl font-bold text-slate-900">
            3 réflexes qui évitent presque tout
          </h2>
          <ol className="stagger mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { emoji: "⏸️", title: "Ralentir", text: "L'urgence est l'arme de l'escroc." },
              { emoji: "☎️", title: "Rappeler", text: "Sur le numéro habituel, jamais celui du message." },
              { emoji: "👥", title: "En parler", text: "Un collègue repère souvent ce qu'on ne voit plus." },
            ].map((r, i) => (
              <li key={r.title} className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-base font-bold text-white">{i + 1}</span>
                <span>
                  <span className="block text-lg font-bold text-slate-900">
                    <span aria-hidden>{r.emoji} </span>
                    {r.title}
                  </span>
                  <span className="mt-0.5 block text-sm text-slate-700">{r.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <GuideFooterCta />
      </main>
    </div>
  );
}
