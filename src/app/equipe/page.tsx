import type { Metadata } from "next";
import { SceneEquipe } from "@/components/illustrations/scenes";
import Image from "next/image";
import Link from "next/link";
import { BellRing, ListChecks, FolderMinus, HandCoins } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { HoverLink } from "@/components/site/hover-link";
import { Alveole, Section, SectionTitle, InShort, NextSteps } from "@/components/site/kit";
import { PrinciplesArt } from "./art";

export const metadata: Metadata = {
  title: "L'équipe",
  description:
    "Sentinelle est conçu en France par le groupe BRUTECH pour les TPE et PME, présenté à la Vibe Coding Arena II. Nos principes et comment nous joindre.",
};

/**
 * L'ÉQUIPE. Règle de l'équipe : rien d'inventé sur le site public.
 * Les membres (prénom, nom, rôle, photo, lien) seront ajoutés quand l'équipe les fournira ; d'ici là, aucun nom.
 * Pas d'adresse de contact inventée : « Nous écrire » renvoie vers les deux portes d'entrée réelles.
 */
const PRINCIPLES = [
  { icon: BellRing, t: "On alerte, on ne bloque pas", d: "Une alerte claire, avec l'action à faire. Le paiement reste votre décision." },
  { icon: ListChecks, t: "Les règles jugent, l'assistant explique", d: "Le verdict vient de règles fixes et vérifiables. L'assistant le reformule en français ; il ne décide jamais seul." },
  { icon: FolderMinus, t: "Le moins de données possible", d: "Aucun dirigeant stocké dans l'annuaire, des empreintes plutôt que des listes, des partenaires qui ne voient que des indicateurs." },
  { icon: HandCoins, t: "Gratuit pour les entreprises", d: "Ce sont la banque, l'expert-comptable ou l'assureur qui équipent leurs clients." },
];

export default function TeamPage() {
  return (
    <SiteShell>
      <PageHero
        title="Conçu en France, pour les TPE et PME"
        lead="Sentinelle est porté par le groupe BRUTECH. Le projet part d'un constat simple : une petite entreprise n'a ni service sécurité ni le temps de vérifier chaque RIB. Elle mérite quand même d'être protégée."
        art={<SceneEquipe className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <Section narrow>
        <InShort
          items={[
            "Un veilleur pour les petites entreprises : il regarde avant vous, vous dit quoi faire et prévient les voisins.",
            "Première version livrée en 32 heures à la Vibe Coding Arena II. Le travail continue.",
            "Quatre principes guident chaque choix, du premier écran à la base de données.",
          ]}
        />
        <PrinciplesArt className="mx-auto mt-10 h-auto w-full max-w-md" />
      </Section>

      <Section id="projet" tone="sky" labelledBy="projet-titre">
        <div className="grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-14">
          <div className="justify-self-start rounded-2xl bg-white p-6">
            <Image src="/site/vca-ii.webp" alt="Logo de la Vibe Coding Arena II" width={1406} height={944} className="h-24 w-auto sm:h-32" />
          </div>
          <SectionTitle
            id="projet-titre"
            title="Né à la Vibe Coding Arena II"
            lead={
              <>
                La première version a été conçue et livrée en 32 heures, sur le thème de la cybersécurité des TPE et PME.
                Le travail continue : les vérifications encore en construction sont listées sur la page{" "}
                <Link href="/securite#en-construction" className="font-medium text-brand-800 underline underline-offset-4 hover:text-brand-900">
                  Sécurité et données
                </Link>
                .
              </>
            }
          />
        </div>
      </Section>

      <Section id="principes" labelledBy="principes-titre">
        <SectionTitle id="principes-titre" title="Ce qui guide nos choix" lead="Quatre règles simples, appliquées dans le produit et pas seulement écrites ici." />
        <ul className="mt-10 grid gap-5 md:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <li key={p.t} className="flex gap-5 rounded-2xl border border-brand-100 bg-white p-6">
              <Alveole tone="brand" className="h-14 w-12 text-white">
                <p.icon aria-hidden className="h-5 w-5" />
              </Alveole>
              <div className="min-w-0">
                <h3 className="text-balance text-lg font-semibold text-slate-900">{p.t}</h3>
                <p className="mt-1.5 max-w-md leading-relaxed text-slate-700">{p.d}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="nous-ecrire" tone="night" labelledBy="ecrire-titre">
        <SectionTitle
          id="ecrire-titre"
          dark
          title="Nous écrire"
          lead="Selon qui vous êtes, voici par où commencer."
        />
        <ul className="mt-10 grid gap-5 md:grid-cols-2">
          <li className="flex flex-col rounded-2xl border border-white/20 bg-white/5 p-6">
            <h3 className="text-xl font-semibold text-white">Vous êtes une banque, un cabinet ou un assureur</h3>
            <p className="mt-2 flex-1 leading-relaxed text-brand-100">
              Découvrez comment équiper vos clients professionnels, ce que vous verrez et ce que vous ne verrez jamais.
            </p>
            <div className="mt-6">
              <HoverLink href="/partenaires-reseau" variant="light">Découvrir l&apos;offre partenaires</HoverLink>
            </div>
          </li>
          <li className="flex flex-col rounded-2xl border border-white/20 bg-white/5 p-6">
            <h3 className="text-xl font-semibold text-white">Vous dirigez une TPE ou une PME</h3>
            <p className="mt-2 flex-1 leading-relaxed text-brand-100">
              Créez l&apos;espace de votre entreprise. C&apos;est gratuit : votre banque, votre expert-comptable ou votre
              assureur vous équipe.
            </p>
            <div className="mt-6">
              <HoverLink href="/signup" variant="light">Créer l&apos;espace de mon entreprise</HoverLink>
            </div>
          </li>
        </ul>
      </Section>

      <NextSteps
        items={[
          { href: "/comment-ca-marche", title: "Comment ça marche", text: "Comment Sentinelle juge une situation et vous prévient avant de payer." },
          { href: "/securite", title: "Sécurité et données", text: "Les protections de votre espace et ce que nous gardons." },
          { href: "/partenaires-reseau", title: "Banques, cabinets et assureurs", text: "Comment vos partenaires vous équipent, sans que vous payiez." },
        ]}
      />
    </SiteShell>
  );
}
