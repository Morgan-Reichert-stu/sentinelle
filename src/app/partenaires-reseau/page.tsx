import type { Metadata } from "next";
import { SceneReseau } from "@/components/illustrations/scenes";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { HoverLink } from "@/components/site/hover-link";
import { Alveole, Section, SectionTitle, InShort, InPageToc, Faq, NextSteps } from "@/components/site/kit";
import { NetworkArt } from "./art";

export const metadata: Metadata = {
  title: "Banques, cabinets et assureurs",
  description:
    "Équipez vos clients professionnels de Sentinelle : ils ne paient rien, vous certifiez leur identité, et vous ne voyez que des indicateurs.",
};

/**
 * PAGE PUBLIQUE pour les partenaires du réseau (/partenaires-reseau) : banques, cabinets d'expertise comptable,
 * assureurs et courtiers. Modèle : l'entreprise ne paie jamais, ses partenaires l'équipent et financent.
 * Contenu tiré de src/core/partners/portfolio.ts, src/app/(app)/portefeuille et de la certification.
 * Aucun logo ni nom de partenaire (aucun accord signé), aucune donnée de démo, aucun tarif inventé.
 * Ancres #banques et #cabinets : la barre du site y pointe.
 */

const linkClass = "font-medium text-brand-700 underline underline-offset-2 hover:text-brand-900";
const ghostOnNight =
  "inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 text-[15px] font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const LEVELS: { n: number; t: string; bank: boolean; by: string }[] = [
  { n: 1, t: "L'entreprise existe au registre et elle est votre cliente", bank: true, by: "Registre public et votre attestation" },
  { n: 2, t: "L'adresse de son site et de ses mails est prouvée", bank: false, by: "À faire par le client" },
  { n: 3, t: "Son IBAN est vérifié", bank: true, by: "Attesté par la banque" },
  { n: 4, t: "Son dirigeant est vérifié", bank: true, by: "Attesté par vous" },
];

const STEPS: { t: string; d: string }[] = [
  {
    t: "Nous vérifions votre habilitation, à la main",
    d: "Vous candidatez avec votre numéro : inscription à l'Ordre des experts-comptables, immatriculation à l'ORIAS (registre des intermédiaires en assurance), ou agrément de l'ACPR (liste REGAFI). L'équipe Sentinelle le contrôle sur le registre officiel avant de vous agréer.",
  },
  {
    t: "Vous inscrivez vos clients par leur SIREN",
    d: "Depuis votre portefeuille : le SIREN, l'adresse du dirigeant, et ce que vous attestez (l'entreprise est votre cliente, son dirigeant est vérifié ; pour une banque, l'IBAN du compte pro). Le registre public confirme l'entreprise. Seuls les partenaires agréés peuvent inscrire des entreprises.",
  },
  {
    t: "Votre client donne son accord",
    d: "Il reçoit un lien par mail, prouve son adresse avec un code à 6 chiffres, accepte les conditions et ce que vous verrez (et ne verrez jamais). Son espace démarre certifié. S'il a déjà un espace, il reçoit une demande qu'il accepte ou refuse.",
  },
  {
    t: "Vous suivez votre portefeuille",
    d: "Niveau de certification, score de résilience sur 100, alertes ouvertes : vous repérez les clients exposés et les liens entre eux.",
  },
];

const SEES = [
  "Le niveau de certification de chaque client",
  "Son score de résilience : sa note de protection, sur 100",
  "Le nombre d'alertes ouvertes, par gravité, et la date de la dernière",
  "Les liens entre vos clients (qui est fournisseur de qui)",
];
const NEVER = ["Le contenu des mails", "Les IBAN", "Les montants détaillés", "Les noms des salariés"];

const FAQ = [
  {
    q: "Comment mon habilitation est-elle vérifiée ?",
    text: "En candidatant, vous indiquez votre numéro : inscription à l'Ordre des experts-comptables, immatriculation ORIAS ou agrément ACPR (REGAFI). L'équipe Sentinelle le vérifie à la main sur le registre officiel. Votre espace reste « en cours de vérification » jusque-là, et vous ne pouvez inscrire aucun client avant.",
    a: (
      <p>
        En candidatant, vous indiquez votre numéro : inscription à l&apos;Ordre des experts-comptables, immatriculation
        ORIAS ou agrément ACPR (REGAFI). L&apos;équipe Sentinelle le vérifie à la main sur le registre officiel. Votre espace
        reste « en cours de vérification » jusque-là, et vous ne pouvez inscrire aucun client avant.
      </p>
    ),
  },
  {
    q: "Mon client doit-il donner son accord ?",
    text: "Oui, toujours. Un client qui a déjà un espace reçoit une demande qui détaille ce que vous verrez et ne verrez jamais ; il accepte ou refuse. Un client sans espace reçoit un lien d'activation qui demande son accord explicite. Il peut retirer votre accès à tout moment, depuis la rubrique Mon entreprise.",
    a: (
      <p>
        Oui, toujours. Un client qui a déjà un espace reçoit une demande qui détaille ce que vous verrez et ne verrez
        jamais ; il accepte ou refuse. Un client sans espace reçoit un lien d&apos;activation qui demande son accord
        explicite. Il peut retirer votre accès à tout moment, depuis la rubrique Mon entreprise.
      </p>
    ),
  },
  {
    q: "Quelles données de mes clients vais-je voir ?",
    text: "Des indicateurs seulement : niveau de certification, score de résilience sur 100, nombre d'alertes ouvertes par gravité et liens entre vos clients. Jamais le contenu des mails, les IBAN, les montants détaillés ni les noms des salariés. Le serveur ne vous transmet que ces indicateurs.",
    a: (
      <p>
        Des indicateurs seulement : niveau de certification, score de résilience sur 100, nombre d&apos;alertes ouvertes par
        gravité et liens entre vos clients. Jamais le contenu des mails, les IBAN, les montants détaillés ni les noms des
        salariés. Le serveur ne vous transmet que ces indicateurs (voir{" "}
        <Link href="/securite#cloisonnement" className={linkClass}>Sécurité et données</Link>).
      </p>
    ),
  },
  {
    q: "Combien cela coûte-t-il ?",
    text: "Pour l'entreprise cliente, rien : elle ne paie jamais. Pour votre structure, les tarifs sont sur devis. Une intégration à vos outils, par l'API ou en marque blanche, se discute au même moment.",
    a: (
      <p>
        Pour l&apos;entreprise cliente, rien : elle ne paie jamais. Pour votre structure, les tarifs sont sur devis.
        Une intégration à vos outils, par l&apos;API ou en marque blanche, se discute au même moment.
      </p>
    ),
  },
];

const TOC = [
  { href: "#role", label: "Qui équipe, et comment" },
  { href: "#banques", label: "Banques" },
  { href: "#cabinets", label: "Cabinets d'expertise comptable" },
  { href: "#assureurs", label: "Assureurs et courtiers" },
  { href: "#parcours", label: "Équiper un client" },
  { href: "#visibilite", label: "Ce que vous voyez" },
  { href: "#questions-partenaires", label: "Questions des partenaires" },
];

export default function PartenairesReseauPage() {
  return (
    <SiteShell>
      <PageHero
        title="Équipez vos clients. Ils ne paient rien."
        lead="Banques, cabinets d'expertise comptable, assureurs et courtiers : vous connaissez déjà vos clients professionnels. Sentinelle transforme ce que vous avez vérifié en identité certifiée, et les protège des faux RIB et des usurpations."
        updated="7 décembre 2026"
        art={<SceneReseau className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <HoverLink href="/signup/partenaire" variant="light">Équiper mes clients</HoverLink>
          <Link href="/connecteurs" className={ghostOnNight}>Voir l&apos;API et les connecteurs</Link>
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_17rem] lg:gap-16">
          <div>
            <InShort
              items={[
                "Vos clients professionnels ne paient rien : c'est vous qui les équipez.",
                "Ce que vous avez déjà vérifié (SIREN, dirigeant, IBAN) devient leur identité certifiée.",
                "Vous voyez des indicateurs de risque, jamais les mails, les IBAN ni les montants de vos clients.",
              ]}
            />
            <figure className="mt-10">
              <NetworkArt className="mx-auto h-auto w-full max-w-sm" />
              <figcaption className="mt-3 text-center text-sm text-slate-600">
                Plus vous reliez de clients, plus chacun est protégé.
              </figcaption>
            </figure>
          </div>
          <InPageToc items={TOC} />
        </div>
      </Section>

      <Section id="role" tone="sky" labelledBy="role-titre">
        <SectionTitle
          id="role-titre"
          title="L'entreprise ne paie jamais. Ses partenaires l'équipent."
          lead="Une TPE n'achète pas un outil anti-fraude. Elle fait confiance à sa banque, à son expert-comptable, à son assureur. C'est donc vous qui l'équipez, chacun avec ce qu'il sait déjà."
        />

        <div className="mt-12 grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div id="banques" className="scroll-mt-24">
            <h3 className="text-balance text-xl font-semibold text-slate-900">La banque certifie dès l&apos;ouverture du compte</h3>
            <p className="mt-3 max-w-[60ch] leading-relaxed text-slate-700">
              À l&apos;ouverture d&apos;un compte professionnel, vous avez déjà vérifié le SIREN, le dirigeant et
              l&apos;IBAN. Votre attestation s&apos;applique quand le SIREN correspond. Il ne reste au client qu&apos;à
              prouver son domaine pour atteindre le niveau 4.
            </p>
            <figure className="mt-8 rounded-2xl bg-brand-900 p-6 text-white sm:p-8">
              <ol className="space-y-3">
                {LEVELS.map((l) => (
                  <li
                    key={l.n}
                    className={`flex items-center gap-4 rounded-xl px-4 py-3 ${l.bank ? "bg-white text-brand-900" : "border border-dashed border-white/60 text-white"}`}
                  >
                    <Alveole tone={l.bank ? "brand" : "white"} outline={!l.bank} className="h-10 w-9 text-sm font-semibold text-white">
                      <span className="font-mono">{l.n}</span>
                    </Alveole>
                    <span className="flex flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <span className="font-medium">
                        <span className="sr-only">Niveau {l.n} : </span>
                        {l.t}
                      </span>
                      <span className="text-sm">{l.by}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <figcaption className="mt-5 text-sm leading-relaxed text-brand-100">
                Les quatre niveaux de certification d&apos;une entreprise. Sur fond blanc : les preuves apportées par l&apos;attestation de la banque. En pointillés : ce qui reste à faire par le client. Les niveaux se suivent&nbsp;: les niveaux 3 et 4 s&apos;activent dès que le domaine est prouvé.
              </figcaption>
            </figure>
          </div>

          <div className="space-y-10 lg:pt-1">
            <div id="cabinets" className="scroll-mt-24 rounded-2xl border border-brand-100 bg-white p-6">
              <h3 className="text-balance text-xl font-semibold text-slate-900">L&apos;expert-comptable relie ses clients</h3>
              <p className="mt-3 max-w-[60ch] leading-relaxed text-slate-700">
                Vous équipez votre portefeuille et attestez l&apos;identité de l&apos;entreprise et de son dirigeant,
                grâce à la lettre de mission. Vos clients sont souvent clients et fournisseurs les uns des autres : une
                fois reliés, ils se confirment mutuellement un changement de RIB ou un mail douteux.
              </p>
            </div>
            <div id="assureurs" className="scroll-mt-24 rounded-2xl border border-brand-100 bg-white p-6">
              <h3 className="text-balance text-xl font-semibold text-slate-900">L&apos;assureur finance la prévention</h3>
              <p className="mt-3 max-w-[60ch] leading-relaxed text-slate-700">
                Assureurs et courtiers équipent leurs assurés professionnels pour réduire les sinistres de fraude. Vous
                attestez l&apos;identité de l&apos;entreprise et de son dirigeant à la souscription du contrat.
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section id="parcours" labelledBy="parcours-titre">
        <SectionTitle id="parcours-titre" title="Comment vous équipez un client" lead="Quatre étapes, du contrôle de votre statut au suivi du portefeuille." />
        <ol className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.t} className="flex gap-4">
              <Alveole tone="brand" className="h-11 w-10 text-sm font-semibold text-white">
                <span className="font-mono">{i + 1}</span>
              </Alveole>
              <div className="min-w-0">
                <h3 className="text-balance text-lg font-semibold text-slate-900">{s.t}</h3>
                <p className="mt-1.5 max-w-[60ch] leading-relaxed text-slate-700">{s.d}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-10 max-w-[65ch] leading-relaxed text-slate-700">
          Le client garde la main : il retire votre accès à tout moment depuis son espace, rubrique Mon entreprise.
        </p>
      </Section>

      <Section id="visibilite" tone="sky" labelledBy="visibilite-titre">
        <SectionTitle id="visibilite-titre" title="Vous voyez le risque, pas les affaires de vos clients" />
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-brand-100 bg-white p-6">
            <h3 className="text-lg font-semibold text-slate-900">Ce que vous voyez</h3>
            <ul className="mt-4 space-y-3">
              {SEES.map((s) => (
                <li key={s} className="flex gap-3 leading-relaxed text-slate-700">
                  <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-verified" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-brand-100 bg-white p-6">
            <h3 className="text-lg font-semibold text-slate-900">Ce que vous ne voyez jamais</h3>
            <ul className="mt-4 space-y-3">
              {NEVER.map((s) => (
                <li key={s} className="flex gap-3 leading-relaxed text-slate-700">
                  <X aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-alert" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-8 max-w-[65ch] text-sm leading-relaxed text-slate-700">
          Le serveur ne vous transmet que des indicateurs, jamais les données elles-mêmes. Détails sur la page{" "}
          <Link href="/securite#cloisonnement" className={linkClass}>Sécurité et données</Link>.
        </p>
      </Section>

      <Section id="difference" labelledBy="difference-titre">
        <div className="grid gap-8 lg:grid-cols-[17rem_1fr] lg:gap-16">
          <SectionTitle id="difference-titre" title="Ce qui existe déjà, et ce que nous ajoutons" />
          <div className="max-w-[68ch] space-y-5 text-lg leading-relaxed text-slate-700">
            <p>
              Sis ID et Trustpair vérifient les coordonnées bancaires des fournisseurs pour les grands comptes, sur devis.
              La vérification du bénéficiaire, faite par les banques, compare le nom et l&apos;IBAN au moment du virement.
            </p>
            <p>
              Sentinelle s&apos;adresse aux TPE et PME, et juge une situation entière : le mail, l&apos;IBAN,
              l&apos;agenda, les habitudes de paiement et le réseau. En cas de doute, il fait confirmer par le vrai
              partenaire, membre du réseau. Sentinelle alerte et explique ; il ne bloque jamais un paiement.
            </p>
          </div>
        </div>
      </Section>

      <Section id="questions-partenaires" tone="sky" labelledBy="faq-titre" narrow>
        <SectionTitle id="faq-titre" title="Les questions des partenaires" />
        <div className="mt-8">
          <Faq id="faq-partenaires" items={FAQ} />
        </div>
      </Section>

      <Section id="integration" tone="night" labelledBy="integration-titre">
        <SectionTitle
          id="integration-titre"
          dark
          title="Dans vos outils, à vos conditions"
          lead="Une API publique vérifie un IBAN ou une adresse mail et reçoit les nouveaux IBAN et factures de vos outils. Une intégration en marque blanche se discute avec chaque partenaire. Les tarifs sont sur devis."
        />
        <div className="mt-8 flex flex-wrap gap-3">
          <HoverLink href="/signup/partenaire" variant="light">Équiper mes clients</HoverLink>
          <Link href="/connecteurs" className={ghostOnNight}>Voir l&apos;API et les connecteurs</Link>
        </div>
      </Section>

      <NextSteps
        items={[
          { href: "/connecteurs", title: "Connecteurs et API", text: "Brancher Sentinelle sur vos outils et vérifier un IBAN par l'API." },
          { href: "/securite", title: "Sécurité et données", text: "Comment les données de vos clients sont protégées et cloisonnées." },
          { href: "/comment-ca-marche", title: "Comment ça marche", text: "Ce que vos clients voient quand un paiement paraît suspect." },
        ]}
      />
    </SiteShell>
  );
}
