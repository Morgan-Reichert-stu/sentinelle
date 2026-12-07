import type { Metadata } from "next";
import { SceneGuide } from "@/components/illustrations/scenes";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Alveole, NextSteps, Section, SectionTitle } from "@/components/site/kit";
import { PageHero, SiteShell } from "@/components/site/site-shell";
import { getSituation } from "@/core/guide/situations";
import { GuideSearch } from "./guide-search";

export const metadata: Metadata = {
  title: "Que faire si… ? Le guide des bons réflexes",
  description:
    "Faux RIB, fraude au président, faux lien, faux conseiller bancaire : comment reconnaître chaque situation et quoi faire, étape par étape. Gratuit, sans inscription.",
};

/**
 * GUIDE PUBLIC « QUE FAIRE SI… ? » (sans connexion, aucune donnée de session).
 * Contenu : src/core/guide/situations.ts. Les alertes de la console y renvoient (« En savoir plus »).
 * Ordre : urgence « J'ai déjà payé » (dans l'en-tête) → recherche → toutes les situations → trois réflexes.
 */

const REFLEXES = [
  { title: "Ralentir", text: "L'urgence est l'arme de l'escroc. Une vraie demande supporte toujours une vérification." },
  { title: "Rappeler", text: "Sur le numéro que vous connaissez déjà, jamais sur celui donné dans le message." },
  { title: "En parler", text: "Un collègue ou votre expert-comptable repère souvent ce qu'on ne voit plus." },
];

export default function GuidePage() {
  const paid = getSituation("deja-paye")!;

  return (
    <SiteShell>
      <PageHero
        title="Que faire si… ?"
        lead="Un RIB qui change, un faux dirigeant pressé, un appel « de la banque » : pour chaque situation, comment la reconnaître et quoi faire, étape par étape."
        updated="7 décembre 2026"
        art={<SceneGuide className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      >
        <Link
          href={`/guide/${paid.slug}`}
          className="group mt-8 flex max-w-xl items-center gap-4 rounded-2xl border-l-4 border-alert bg-white p-5 text-slate-900 shadow-[0_16px_40px_-24px_rgba(0,0,0,0.6)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-alert">Urgence</span>
            <span className="mt-0.5 block text-lg font-semibold group-hover:underline group-hover:underline-offset-4">J&apos;ai déjà payé un fraudeur</span>
            <span className="mt-0.5 block text-[15px] leading-relaxed text-slate-700">Chaque heure compte. Les gestes à faire maintenant, dans l&apos;ordre.</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-alert transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
        </Link>
      </PageHero>

      <Section labelledBy="guide-list-title">
        <GuideSearch />
      </Section>

      <Section tone="sky" labelledBy="reflexes">
        <SectionTitle id="reflexes" title="Trois réflexes qui évitent presque tout" lead="Ils valent pour toutes les situations du guide, dans cet ordre." />
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {REFLEXES.map((r, i) => (
            <li key={r.title} className="rounded-2xl border border-brand-100 bg-white p-6">
              <Alveole tone={i === 0 ? "beacon" : "brand"} className="h-11 w-10 text-base font-semibold text-white">
                <span className={i === 0 ? "text-brand-900" : undefined}>{i + 1}</span>
              </Alveole>
              <h3 className="mt-4 text-xl font-semibold text-slate-900">{r.title}</h3>
              <p className="mt-2 leading-relaxed text-slate-700">{r.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <NextSteps
        items={[
          { href: "/observatoire", title: "Observatoire de la fraude", text: "Les chiffres officiels et les six arnaques qui visent le plus les TPE et PME." },
          { href: "/comment-ca-marche", title: "Comment ça marche", text: "Comment Sentinelle vous prévient avant le paiement, sans rien bloquer." },
          { href: "/questions", title: "Questions fréquentes", text: "Qui paie, ce que Sentinelle lit et ne lit pas, ce qu'il fait d'une alerte." },
        ]}
      />
    </SiteShell>
  );
}
