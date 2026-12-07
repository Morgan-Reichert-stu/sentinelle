import type { Metadata } from "next";
import { SiteShell } from "@/components/site/site-shell";
import { Quiz } from "./quiz";

export const metadata: Metadata = {
  title: "Sentinelle vous correspond-il ?",
  description: "Cinq questions anonymes pour savoir en une minute ce que Sentinelle peut faire pour votre entreprise.",
};

/** Questionnaire anonyme : réponses calculées dans le navigateur, rien n'est envoyé ni enregistré. */
export default function QuestionnairePage() {
  return (
    <SiteShell>
      <section className="border-b border-brand-100 bg-brand-50">
        <div className="mx-auto max-w-4xl px-6 pb-10 pt-16 sm:pt-20">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Sentinelle vous correspond-il&nbsp;?</h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-700">
            Cinq questions, une minute, pour savoir ce que Sentinelle peut faire pour vous sans parcourir tout le site.
          </p>
          <p className="mt-2 text-sm text-slate-600">Anonyme&nbsp;: vos réponses restent dans votre navigateur, rien n&apos;est envoyé ni enregistré.</p>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-6 py-10 sm:py-14">
        <Quiz />
      </section>
    </SiteShell>
  );
}
