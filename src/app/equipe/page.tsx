import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { HoverLink } from "@/components/site/hover-link";

export const metadata: Metadata = {
  title: "L'équipe",
  description: "Sentinelle est conçu en France par le groupe BRUTECH, présenté à la Vibe Coding Arena II.",
};

/**
 * L'ÉQUIPE. Règle de l'équipe : rien d'inventé sur le site public.
 * Les membres (prénom, nom, rôle, photo, lien) seront ajoutés quand l'équipe les fournira ; d'ici là, aucun nom.
 */
const PRINCIPLES = [
  { t: "On alerte, on ne bloque pas", d: "Une alerte claire, avec l'action à faire. Le paiement reste votre décision." },
  { t: "Les règles jugent, l'IA explique", d: "Le verdict vient de règles fixes et vérifiables. L'IA reformule en français, elle ne décide jamais seule." },
  { t: "Le moins de données possible", d: "Aucun dirigeant stocké, des empreintes plutôt que des listes, des partenaires qui ne voient que des agrégats." },
  { t: "Gratuit pour les entreprises", d: "Ce sont la banque, l'expert-comptable ou l'assureur qui équipent leurs clients." },
];

export default function TeamPage() {
  return (
    <SiteShell>
      <PageHero
        title="Conçu en France, pour les TPE et PME"
        lead="Sentinelle est porté par le groupe BRUTECH. Le projet est né d'un constat simple : une petite entreprise n'a ni service sécurité ni le temps de vérifier chaque RIB, alors que les fraudes au virement explosent."
      />

      <section aria-labelledby="projet" className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-[auto_1fr]">
        <Image src="/site/vca-ii.webp" alt="Logo de la Vibe Coding Arena II" width={1406} height={944} className="h-28 w-auto" />
        <div>
          <h2 id="projet" className="text-balance text-3xl font-semibold tracking-tight text-slate-900">Présenté à la Vibe Coding Arena II</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-600">
            La première version a été conçue et livrée en 32 heures, sur le thème de la cybersécurité des TPE et PME. Le travail continue&nbsp;: les vérifications encore en construction sont listées sur la page <Link href="/securite" className="text-brand-800 underline underline-offset-4 hover:text-brand-900">Sécurité et données</Link>.
          </p>
        </div>
      </section>

      <section aria-labelledby="principes" className="border-y border-brand-100 bg-brand-50">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 id="principes" className="text-balance text-3xl font-semibold tracking-tight text-slate-900">Ce qui guide nos choix</h2>
          <dl className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <div key={p.t} className="border-l-2 border-brand-700 pl-5">
                <dt className="text-lg font-semibold text-slate-900">{p.t}</dt>
                <dd className="mt-1 max-w-md text-[15px] leading-relaxed text-slate-600">{p.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="contact" className="mx-auto max-w-6xl px-6 py-16">
        <h2 id="contact" className="text-balance text-3xl font-semibold tracking-tight text-slate-900">Travailler avec nous</h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-600">
          Vous êtes une banque, un cabinet d&apos;expertise comptable ou un assureur et vous voulez protéger vos clients professionnels&nbsp;?
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <HoverLink href="/partenaires-reseau">Découvrir l&apos;offre partenaires</HoverLink>
          <HoverLink href="/signup" variant="dark" size="md" className="border-slate-300 bg-white text-brand-900 hover:bg-slate-50">Créer la page de mon entreprise</HoverLink>
        </div>
      </section>
    </SiteShell>
  );
}
