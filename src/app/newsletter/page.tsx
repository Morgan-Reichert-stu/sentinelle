import type { Metadata } from "next";
import { SceneLettre } from "@/components/illustrations/scenes";
import Link from "next/link";
import { HexList, InShort, NextSteps, Section, SectionTitle, StatusBadge } from "@/components/site/kit";
import { PageHero, SiteShell } from "@/components/site/site-shell";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";

export const metadata: Metadata = {
  title: "Le mois de la fraude : la lettre mensuelle",
  description:
    "Une lettre par mois pour les TPE et PME : les arnaques à connaître, les chiffres officiels sourcés et des réflexes concrets. Gratuite, ouverte à tous, désinscription en un clic.",
};

/**
 * PAGE DE LA LETTRE MENSUELLE « LE MOIS DE LA FRAUDE » (publique, sans connexion).
 * RÈGLE : aucun chiffre du réseau Sentinelle tant que le réseau réel n'a pas assez de données
 * (l'instance de démonstration ne contient que des données fictives). On le dit honnêtement.
 * Inscription : src/components/newsletter/subscribe-form.tsx → ./actions.ts (double inscription : lien de
 * confirmation par mail, page ./confirmer ; preuve en base, migration 0026).
 * L'envoi mensuel n'est pas encore en service (voir src/core/newsletter/newsletter.ts).
 */

const REFLEXES = [
  { title: "Un nouveau RIB ? On rappelle avant de payer.", text: "Appelez le fournisseur au numéro que vous connaissez déjà, jamais à celui du mail.", href: "/guide/faux-rib" },
  { title: "Urgent et confidentiel : on ralentit.", text: "Une demande de virement « secrète » au nom du dirigeant se vérifie toujours par un autre canal.", href: "/guide/fraude-au-president" },
  { title: "Jamais de mot de passe depuis un lien reçu.", text: "Ouvrez vous-même le site depuis vos favoris. Un vrai service ne demande pas vos codes par mail.", href: "/guide/hameconnage" },
  { title: "Lisez l'adresse lettre par lettre.", text: "Les fraudeurs achètent des domaines presque identiques à ceux de vos partenaires : une lettre en plus ou en moins.", href: "/guide/domaine-sosie" },
];

const linkCls = "font-medium text-brand-700 underline decoration-brand-200 underline-offset-4 hover:decoration-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";


export default function NewsletterPage() {
  return (
    <SiteShell>
      <PageHero
        title="Le mois de la fraude"
        lead="Une lettre par mois pour les TPE et PME : les arnaques à connaître, les chiffres officiels sourcés et des réflexes concrets. Gratuite, ouverte à tous."
        art={<SceneLettre className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      >
        <div id="abonnement" className="mt-8 max-w-xl scroll-mt-24 rounded-2xl bg-white p-5 text-slate-700 sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900">Recevoir la lettre</h2>
          <p className="mb-4 mt-1 text-[15px] leading-relaxed text-slate-600">Votre adresse mail ne sert qu&apos;à cette lettre. Vous confirmerez votre inscription par un lien reçu par mail.</p>
          <SubscribeForm />
        </div>
      </PageHero>

      <Section>
        <div className="max-w-2xl">
          <InShort
            items={[
              <>L&apos;inscription est ouverte dès maintenant. Le premier numéro partira dès que l&apos;envoi mensuel sera en service.</>,
              <>Chaque numéro&nbsp;: les arnaques du moment, les chiffres officiels avec leur source et 3 à 5 réflexes concrets.</>,
              <>Aucun chiffre du réseau Sentinelle n&apos;est publié tant que le réseau n&apos;a pas assez de membres.</>,
            ]}
          />
        </div>
      </Section>

      <Section tone="sky" labelledBy="contenu-lettre">
        <SectionTitle id="contenu-lettre" title="Ce que contient chaque numéro" lead="Court, lisible sur un téléphone, sans jargon." />
        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          <li className="flex flex-col rounded-2xl border border-brand-100 bg-white p-6">
            <div><StatusBadge status="available" /></div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">Les chiffres officiels</h3>
            <p className="mt-2 leading-relaxed text-slate-700">
              Banque de France, Cybermalveillance.gouv.fr : les derniers chiffres publiés, toujours avec leur source.
            </p>
            <p className="mt-auto pt-4 text-[15px]"><Link href="/observatoire" className={linkCls}>Les voir dans l&apos;Observatoire</Link></p>
          </li>
          <li className="flex flex-col rounded-2xl border border-brand-100 bg-white p-6">
            <div><StatusBadge status="available" /></div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">Les arnaques et les bons réflexes</h3>
            <p className="mt-2 leading-relaxed text-slate-700">
              Comment reconnaître les arnaques du moment, et le geste qui les arrête, avec un lien vers la fiche du guide.
            </p>
            <p className="mt-auto pt-4 text-[15px]"><Link href="/guide" className={linkCls}>Ouvrir le guide</Link></p>
          </li>
          <li className="flex flex-col rounded-2xl border border-brand-100 bg-white p-6">
            <div><StatusBadge status="building" /></div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">Les tendances du réseau</h3>
            <p className="mt-2 leading-relaxed text-slate-700">
              Les menaces confirmées par les entreprises du réseau. Elles seront publiées quand le réseau comptera assez de membres, jamais avant.
            </p>
            <p className="mt-auto pt-4 text-[15px]"><Link href="/observatoire#reseau" className={linkCls}>Les règles de publication</Link></p>
          </li>
        </ul>
      </Section>

      <Section labelledBy="reflexes">
        <SectionTitle id="reflexes" title="Quatre réflexes à garder en tête" lead="En attendant le premier numéro, ceux qui reviennent dans presque toutes les situations." />
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {REFLEXES.map((r) => (
            <li key={r.title} className="rounded-2xl border border-slate-200 p-6">
              <h3 className="text-lg font-semibold text-slate-900">{r.title}</h3>
              <p className="mt-2 leading-relaxed text-slate-700">{r.text}</p>
              <p className="mt-3 text-[15px]"><Link href={r.href} className={linkCls}>Lire la fiche du guide<span className="sr-only"> : {r.title}</span></Link></p>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="night" labelledBy="donnees">
        <SectionTitle id="donnees" dark title="Ce que nous faisons de votre adresse" />
        <HexList
          dark
          className="mt-8 max-w-2xl text-lg"
          items={[
            "Vous confirmez votre inscription par un lien reçu par mail. Sans ce clic, vous ne recevez rien : personne ne peut vous abonner à votre insu.",
            "Nous gardons votre adresse, la date de la demande et celle de la confirmation : c'est la preuve de votre accord. Si vous êtes connecté à Sentinelle, l'inscription est rattachée à votre entreprise.",
            "Elle ne sert qu'à cette lettre. Elle n'est ni vendue ni prêtée.",
            "Chaque numéro contiendra un lien de désinscription. Vous pouvez aussi retirer votre accord à tout moment.",
          ]}
        />
        <p className="mt-6 text-[15px] text-brand-100">
          Le détail&nbsp;:{" "}
          <Link href="/confidentialite#lettre" className="font-medium text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            politique de confidentialité
          </Link>
        </p>
      </Section>

      <NextSteps
        items={[
          { href: "/observatoire", title: "Observatoire de la fraude", text: "Les chiffres officiels, leurs sources et le déroulé type d'une arnaque." },
          { href: "/guide", title: "Que faire si… ?", text: "Pour chaque situation, comment la reconnaître et quoi faire, étape par étape." },
          { href: "/questions", title: "Questions fréquentes", text: "Qui paie, ce que Sentinelle lit et ne lit pas, ce qu'il fait d'une alerte." },
        ]}
      />
    </SiteShell>
  );
}
