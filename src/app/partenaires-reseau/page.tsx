import type { Metadata } from "next";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { HoverLink } from "@/components/site/hover-link";

export const metadata: Metadata = {
  title: "Banques, cabinets et assureurs | Sentinelle",
  description:
    "Équipez vos clients professionnels de Sentinelle : ils ne paient rien, vous certifiez leur identité, et vous ne voyez que des indicateurs agrégés.",
};

/**
 * PAGE PUBLIQUE pour les partenaires du réseau (/partenaires-reseau) : banques, cabinets d'expertise comptable,
 * assureurs et courtiers. Modèle : l'entreprise ne paie jamais, ses partenaires l'équipent et financent.
 * Contenu tiré de src/core/partners/portfolio.ts et de la certification (src/core/network/registry.ts).
 * Aucun logo ni nom de partenaire (aucun accord signé), aucune donnée de démo, aucun tarif inventé.
 * Une seule audace : l'échelle des niveaux, qui montre ce que la banque a déjà prouvé.
 */

const linkClass = "font-medium text-brand-700 underline underline-offset-2 hover:text-brand-900";

const LEVELS: { n: number; t: string; bank: boolean; by: string }[] = [
  { n: 1, t: "L'entreprise existe au registre", bank: true, by: "Registre public" },
  { n: 2, t: "Son domaine est prouvé par DNS", bank: false, by: "À faire par le client" },
  { n: 3, t: "Son IBAN est vérifié", bank: true, by: "Attesté par la banque" },
  { n: 4, t: "Son dirigeant est vérifié", bank: true, by: "Attesté par la banque" },
];

const STEPS: { t: string; d: string }[] = [
  {
    t: "Nous vérifions votre habilitation",
    d: "Avant d'équiper un client, votre structure prouve son statut : inscription à l'Ordre des experts-comptables, immatriculation ORIAS, ou agrément ACPR.",
  },
  {
    t: "Vous ajoutez vos clients par leur SIREN",
    d: "Depuis votre portefeuille, un SIREN suffit. Le registre public confirme l'entreprise.",
  },
  {
    t: "Votre client donne son accord",
    d: "S'il a déjà un espace, il reçoit une demande qui détaille ce que vous verrez et ne verrez jamais. Il accepte ou refuse. Sinon, il reçoit un lien d'inscription qui demande son accord explicite.",
  },
  {
    t: "Vous suivez votre portefeuille",
    d: "Niveau de certification, score de résilience, alertes ouvertes : vous repérez les clients exposés et les liens entre eux.",
  },
];

const SEES = [
  "Le niveau de certification de chaque client",
  "Son score de résilience",
  "Le nombre d'alertes ouvertes, par gravité, et la date de la dernière",
  "Les liens entre vos clients (qui est fournisseur de qui)",
];
const NEVER = ["Le contenu des mails", "Les IBAN", "Les montants détaillés", "Les noms des salariés"];

export default function PartenairesReseauPage() {
  return (
    <SiteShell>
      <PageHero
        title="Équipez vos clients. Ils ne paient rien."
        lead="Banques, cabinets d'expertise comptable, assureurs et courtiers : vous connaissez déjà vos clients professionnels. Sentinelle transforme ce que vous avez vérifié en identité certifiée, et les protège des faux RIB et des usurpations."
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <HoverLink href="/signup?partenaire=1" variant="light">Équiper mes clients</HoverLink>
          <Link
            href="/connecteurs"
            className="inline-flex min-h-12 items-center rounded-full px-4 text-[15px] font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Voir l&apos;API et les connecteurs
          </Link>
        </div>
      </PageHero>

      {/* Qui finance quoi */}
      <section aria-labelledby="role" className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 id="role" className="max-w-3xl text-balance text-3xl font-semibold tracking-tight text-slate-900">
            L&apos;entreprise ne paie jamais. Ses partenaires l&apos;équipent.
          </h2>
          <p className="mt-4 max-w-[65ch] text-lg leading-relaxed">
            Une TPE n&apos;achète pas un outil anti-fraude. Elle fait confiance à sa banque, à son expert-comptable, à son
            assureur. C&apos;est donc vous qui l&apos;équipez, chacun avec ce qu&apos;il sait déjà.
          </p>

          <div className="mt-12 grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
            {/* La banque : l'échelle des niveaux */}
            <div>
              <h3 className="text-balance text-xl font-semibold text-slate-900">La banque certifie dès l&apos;ouverture du compte</h3>
              <p className="mt-3 max-w-[60ch] leading-relaxed">
                À l&apos;ouverture d&apos;un compte professionnel, vous avez déjà vérifié le SIREN, le dirigeant et
                l&apos;IBAN. Votre attestation s&apos;applique quand le SIREN correspond. Il ne reste au client qu&apos;à
                prouver son domaine pour atteindre le niveau 4.
              </p>
              <figure className="mt-8 rounded-2xl bg-brand-900 p-6 text-white sm:p-8">
                <ol className="space-y-3">
                  {LEVELS.map((l) => (
                    <li
                      key={l.n}
                      className={`flex items-center gap-4 rounded-xl px-4 py-3 ${l.bank ? "bg-white text-brand-900" : "border border-dashed border-white/50 text-white"}`}
                    >
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-mono text-sm font-semibold ${l.bank ? "bg-brand-700 text-white" : "ring-1 ring-white/60"}`}>
                        {l.n}
                      </span>
                      <span className="flex flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                        <span className="font-medium">{l.t}</span>
                        <span className="text-sm opacity-80">{l.by}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <figcaption className="mt-5 text-sm leading-relaxed text-brand-100">
                  Les quatre niveaux de certification d&apos;une entreprise. En blanc : ce qui est acquis dès l&apos;attestation
                  de la banque.
                </figcaption>
              </figure>
            </div>

            <div className="space-y-10 lg:pt-1">
              <div>
                <h3 className="text-balance text-xl font-semibold text-slate-900">L&apos;expert-comptable relie ses clients</h3>
                <p className="mt-3 max-w-[60ch] leading-relaxed">
                  Vous équipez votre portefeuille et attestez l&apos;identité de l&apos;entreprise et de son dirigeant,
                  grâce à la lettre de mission. Vos clients sont souvent clients et fournisseurs les uns des autres :
                  une fois reliés, ils se confirment mutuellement un changement de RIB ou un mail douteux.
                </p>
              </div>
              <div>
                <h3 className="text-balance text-xl font-semibold text-slate-900">L&apos;assureur finance la prévention</h3>
                <p className="mt-3 max-w-[60ch] leading-relaxed">
                  Assureurs et courtiers équipent leurs assurés professionnels pour réduire les sinistres de fraude. Vous
                  attestez l&apos;identité de l&apos;entreprise et de son dirigeant à la souscription du contrat.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Le parcours : une vraie séquence */}
      <section aria-labelledby="parcours" className="border-t border-slate-200 bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 id="parcours" className="text-balance text-3xl font-semibold tracking-tight text-slate-900">
            Comment vous équipez un client
          </h2>
          <ol className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
            {STEPS.map((s, i) => (
              <li key={s.t} className="grid grid-cols-[2.25rem_1fr] gap-x-3">
                <span aria-hidden="true" className="font-mono text-lg font-semibold leading-7 text-brand-700">{i + 1}.</span>
                <div>
                  <h3 className="text-balance text-lg font-semibold text-slate-900">{s.t}</h3>
                  <p className="mt-1.5 max-w-[60ch] leading-relaxed">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-[65ch] leading-relaxed">
            Le client garde la main : il retire votre accès à tout moment depuis son espace, rubrique Mon entreprise.
          </p>
        </div>
      </section>

      {/* Ce que le partenaire voit */}
      <section aria-labelledby="visibilite" className="border-t border-slate-200 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 id="visibilite" className="max-w-3xl text-balance text-3xl font-semibold tracking-tight text-slate-900">
            Vous voyez le risque, pas les affaires de vos clients
          </h2>
          <div className="mt-10 grid gap-10 md:grid-cols-2">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Ce que vous voyez</h3>
              <ul className="mt-4 space-y-3">
                {SEES.map((s) => (
                  <li key={s} className="flex gap-3 leading-relaxed">
                    <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-brand-700" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Ce que vous ne voyez jamais</h3>
              <ul className="mt-4 space-y-3">
                {NEVER.map((s) => (
                  <li key={s} className="flex gap-3 leading-relaxed">
                    <X aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-8 max-w-[65ch] text-sm leading-relaxed text-slate-600">
            Le cloisonnement est appliqué par la base de données elle-même. Détails sur la page{" "}
            <Link href="/securite" className={linkClass}>Sécurité et données</Link>.
          </p>
        </div>
      </section>

      {/* Positionnement */}
      <section aria-labelledby="difference" className="border-t border-slate-200 py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 lg:grid-cols-[17rem_1fr] lg:gap-16">
          <h2 id="difference" className="text-balance text-2xl font-semibold tracking-tight text-slate-900">
            Ce qui existe déjà, et ce que nous ajoutons
          </h2>
          <div className="max-w-[68ch] space-y-5 leading-relaxed">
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
      </section>

      {/* Intégration et tarifs */}
      <section aria-labelledby="integration" className="bg-brand-900 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 id="integration" className="max-w-3xl text-balance text-3xl font-semibold tracking-tight">
            Dans vos outils, à vos conditions
          </h2>
          <p className="mt-4 max-w-[65ch] text-lg leading-relaxed text-brand-100">
            Une API publique vérifie un IBAN ou une adresse mail et reçoit les événements de vos outils. Une intégration
            en marque blanche se discute avec chaque partenaire. Les tarifs sont sur devis.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <HoverLink href="/signup?partenaire=1" variant="light">Équiper mes clients</HoverLink>
            <Link
              href="/connecteurs"
              className="inline-flex min-h-12 items-center rounded-full px-4 text-[15px] font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Voir l&apos;API et les connecteurs
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
