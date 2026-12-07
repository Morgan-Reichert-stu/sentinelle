import type { Metadata } from "next";
import { SceneFauxRib } from "@/components/illustrations/scenes";
import Link from "next/link";
import type { ReactNode } from "react";
import { Building2, Landmark, Calculator, Shield } from "lucide-react";
import { SiteShell, PageHero } from "@/components/site/site-shell";
import { HoverLink } from "@/components/site/hover-link";
import { Alveole, InPageToc, InShort, NextSteps, Section } from "@/components/site/kit";
import { cn } from "@/lib/utils";
import { ObserveJudgeExplain, ParcoursList } from "./illustrations";

export const metadata: Metadata = {
  title: "Comment ça marche, en pratique",
  description:
    "De l'inscription à la double vérification : ce que fait Sentinelle quand un mail annonce un changement de RIB, qui est prévenu et quoi faire.",
};

/**
 * PAGE PUBLIQUE « Comment ça marche ». Parcours réel en cinq étapes, alignées sur le schéma du haut (ParcoursList) :
 * inscription, certification, analyse, alerte, confirmation. Deux compléments non numérotés : téléphone, argent parti.
 * Aucune donnée de démonstration : uniquement le fonctionnement générique du produit.
 * Barème des signaux (étape 2, bloc « Détails techniques ») tiré des règles par défaut (src/ai/rules/defaults.ts).
 */

const LEVELS = [
  { n: 1, name: "Entreprise identifiée", text: "Le SIREN est vérifié au registre des entreprises, et un partenaire agréé atteste que l'entreprise est sa cliente." },
  { n: 2, name: "Domaine certifié", text: "L'entreprise prouve qu'elle contrôle l'adresse de son site et de ses mails, en ajoutant une ligne de vérification chez son hébergeur." },
  { n: 3, name: "Coordonnées bancaires certifiées", text: "L'IBAN est prouvé par la banque." },
  { n: 4, name: "Dirigeant vérifié", text: "Le partenaire qui a inscrit l'entreprise atteste avoir vérifié l'identité de son dirigeant." },
];

// Poids par défaut, modifiables dans Réglages > Règles (src/ai/rules/defaults.ts)
const SIGNALS: { family: string; rows: [string, number][] }[] = [
  {
    family: "Ce qui est nouveau",
    rows: [
      ["L'IBAN n'est pas celui que le fournisseur a certifié", 55],
      ["Le domaine imite celui du fournisseur", 45],
      ["Le pays de l'IBAN ne correspond pas à celui du fournisseur", 30],
    ],
  },
  {
    family: "Ce qui met la pression",
    rows: [
      ["Le message demande de changer de RIB", 30],
      ["Le message insiste sur l'urgence", 20],
    ],
  },
  {
    family: "Ce qui est en jeu",
    rows: [
      ["Le montant dépasse largement vos habitudes avec ce fournisseur", 35],
      ["Le montant dépasse votre seuil de vigilance", 20],
    ],
  },
];

const THRESHOLDS = [
  { name: "Détendu", value: 55 },
  { name: "Équilibré", value: 40 },
  { name: "Strict", value: 25 },
];

/** Une étape numérotée (dans la liste ordonnée) ou, sans `n`, un complément (section à part, alvéole vide). */
function Step({ n, id, title, tone, children }: { n?: number; id: string; title: string; tone: "white" | "sky"; children: ReactNode }) {
  const Tag = n ? "li" : "section";
  return (
    <Tag id={id} aria-labelledby={n ? undefined : `${id}-titre`} className={cn("scroll-mt-20", tone === "sky" ? "bg-brand-50" : "bg-white")}>
      <div className="mx-auto grid max-w-6xl gap-6 px-6 py-14 lg:grid-cols-[17rem_1fr] lg:gap-12 lg:py-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          {n ? (
            <Alveole tone="brand" className="h-14 w-12 text-xl font-semibold tabular-nums">
              <span className="text-white">{n}</span>
            </Alveole>
          ) : (
            <Alveole tone="brand" outline className="h-14 w-12" />
          )}
          <h2 id={n ? undefined : `${id}-titre`} className="mt-4 text-balance text-2xl font-semibold tracking-tight text-slate-900">
            {n && <span className="sr-only">Étape {n}&nbsp;: </span>}
            {title}
          </h2>
        </div>
        <div className="max-w-2xl space-y-5 text-[17px] leading-relaxed text-slate-700">{children}</div>
      </div>
    </Tag>
  );
}

function H3({ children }: { children: ReactNode }) {
  return <h3 className="pt-2 text-lg font-semibold text-slate-900">{children}</h3>;
}

const TOC = [
  { href: "#inscription", label: "1. L'inscription par un partenaire" },
  { href: "#certification", label: "2. La certification" },
  { href: "#analyse", label: "3. L'analyse" },
  { href: "#alerte", label: "4. L'alerte" },
  { href: "#double-verification", label: "5. La confirmation" },
  { href: "#telephone", label: "À savoir : le téléphone" },
  { href: "#deja-paye", label: "Si l'argent est parti" },
];

/** Bloc repliable : le barème exact, pour qui veut vérifier. <details> natif : clavier et lecteurs d'écran sans script. */
function TechDetails() {
  return (
    <details className="group rounded-2xl border border-brand-200 bg-white">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-3 font-semibold text-slate-900 marker:hidden hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 [&::-webkit-details-marker]:hidden">
        Détails techniques&nbsp;: le poids de chaque signal
        <span aria-hidden className="text-xl leading-none text-brand-700 transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
      </summary>
      <div className="border-t border-brand-100 px-5 pb-5 pt-4">
        <p className="text-[15px] text-slate-700">
          Quelques poids par défaut. Votre entreprise peut les ajuster dans Réglages, Règles. Plusieurs signaux de natures
          différentes pèsent plus qu&apos;un seul signal fort.
        </p>
        <div className="mt-4 space-y-5">
          {SIGNALS.map((g) => (
            <table key={g.family} className="w-full text-[15px]">
              <caption className="pb-1 text-left text-sm font-semibold text-slate-600">{g.family}</caption>
              <thead className="sr-only">
                <tr><th scope="col">Signal</th><th scope="col">Poids</th></tr>
              </thead>
              <tbody>
                {g.rows.map(([label, w]) => (
                  <tr key={label} className="border-t border-brand-100">
                    <td className="py-2 pr-4">{label}</td>
                    <td className="w-12 py-2 text-right font-mono font-semibold tabular-nums text-brand-900">{w}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
        <div className="mt-6 border-t border-brand-200 pt-4">
          <p className="text-[15px] text-slate-700">
            Le seuil de vigilance se choisit par entreprise. Au-dessus, Sentinelle vous alerte. En dessous, il ne dérange personne.
          </p>
          <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-[15px]">
            {THRESHOLDS.map((t) => (
              <div key={t.name} className="flex items-baseline gap-2">
                <dt className="text-slate-600">{t.name}</dt>
                <dd className="font-mono font-semibold tabular-nums text-brand-900">{t.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </details>
  );
}

export default function HowItWorksPage() {
  return (
    <SiteShell>
      <PageHero
        title="Comment ça marche, en pratique"
        lead="Un mail annonce que l'un de vos fournisseurs change de banque. Voici ce que fait Sentinelle, de l'inscription jusqu'au virement."
        updated="7 décembre 2026"
        art={<SceneFauxRib className="h-auto w-full max-w-md lg:w-[30rem] lg:max-w-none" />}
      />

      <Section tone="white" className="[&>div]:py-12 sm:[&>div]:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_16rem] lg:gap-16">
          <div className="space-y-8">
            <InShort
              items={[
                <>Chaque entreprise prouve qui elle est&nbsp;: SIREN, domaine, IBAN, dirigeant. Un faux se repère à ce qu&apos;il ne peut pas prouver.</>,
                <>Quand un mail ou une facture semble douteux, Sentinelle vous dit quoi faire et pourquoi. Il ne bloque rien.</>,
                <>En un clic, vous posez la question au vrai fournisseur. Sa réponse protège aussi ses autres clients.</>,
              ]}
            />
            <div>
              <ParcoursList />
            </div>
          </div>
          <InPageToc items={TOC} label="Les cinq étapes" />
        </div>
      </Section>

      <ol className="list-none">
          <Step n={1} id="inscription" tone="sky" title="Être inscrit par sa banque, son cabinet ou son assureur">
            <p>
              Tout commence par une identité fiable. Une entreprise ne s&apos;inscrit pas seule sur Sentinelle&nbsp;: c&apos;est sa banque,
              son expert-comptable ou son assureur qui l&apos;inscrit. Il la connaît déjà, et c&apos;est ce qui rend un faux si difficile.
            </p>
            <H3>Ce que le partenaire atteste</H3>
            <ul className="space-y-3">
              <li>
                <strong className="font-semibold text-slate-900">Le partenaire est vérifié.</strong> L&apos;équipe Sentinelle contrôle
                à la main son inscription au registre officiel&nbsp;: Ordre des experts-comptables, ORIAS pour les assureurs et courtiers,
                REGAFI pour les banques.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">L&apos;entreprise est sa cliente, son dirigeant est vérifié.</strong>{" "}
                Le SIREN est retrouvé au registre des entreprises&nbsp;; une entreprise fermée ou radiée ne peut pas être inscrite.
                Une banque peut aussi attester l&apos;IBAN du compte professionnel.
              </li>
              <li>
                <strong className="font-semibold text-slate-900">Vous activez votre espace.</strong> Vous recevez un lien par mail.
                Un code à 6 chiffres, envoyé sur votre adresse professionnelle, confirme que c&apos;est bien vous.
              </li>
            </ul>
            <p>
              Vous n&apos;avez aucune pièce à envoyer&nbsp;: l&apos;attestation de votre partenaire remplace les autres preuves.
              Votre banque ou votre cabinet ne propose pas encore Sentinelle&nbsp;? Inscrivez-vous sur la liste d&apos;attente&nbsp;:
              nous le contactons.
            </p>
          </Step>

          <Step n={2} id="certification" tone="white" title="Certifier son entreprise, en quatre niveaux">
            <p>Chaque niveau ajoute une preuve. Plus le niveau est haut, plus un faux est facile à repérer.</p>
            <ol className="divide-y divide-slate-200 border-y border-slate-200">
              {LEVELS.map((l) => (
                <li key={l.n} className="grid grid-cols-[5.5rem_1fr] gap-4 py-3">
                  <span className="flex items-start gap-2 text-sm font-semibold text-brand-700">
                    <Alveole tone="brand" outline className="mt-0.5 h-4 w-3.5" />
                    Niveau {l.n}
                  </span>
                  <span>
                    <span className="font-semibold text-slate-900">{l.name}.</span> {l.text}
                  </span>
                </li>
              ))}
            </ol>
            <p>
              Les niveaux 1 et 4 viennent de l&apos;attestation de votre partenaire, le niveau 3 de votre banque. Il vous reste à
              prouver votre domaine (niveau 2) pour obtenir le badge à poser sur votre site.
            </p>
          </Step>

          <Step n={3} id="analyse" tone="sky" title="Un mail arrive : les outils observent, les règles jugent">
            <p>
              Un mail annonce un changement de RIB d&apos;un de vos fournisseurs, avec une facture à régler vite. Sentinelle
              l&apos;analyse dès qu&apos;il le reçoit, en trois temps qui ne se mélangent jamais.
            </p>
            <p className="rounded-xl border border-slate-200 bg-white p-4 text-[15px]">
              <span className="font-semibold text-slate-900">Comment il le reçoit aujourd&apos;hui&nbsp;:</span> vous collez
              l&apos;adresse ou l&apos;IBAN à vérifier, ou votre logiciel de comptabilité ou de factures les transmet. Le
              branchement direct sur votre messagerie est en construction.
            </p>
            <ObserveJudgeExplain />
            <p>
              Notre règle tient en une phrase&nbsp;: les outils observent, les règles jugent, l&apos;assistant explique. Le score
              ne dépend jamais du texte rédigé par l&apos;assistant.
            </p>
            <TechDetails />
          </Step>

          <Step n={4} id="alerte" tone="white" title="L'alerte : la bonne personne, une seule action">
            <H3>Qui est prévenu</H3>
            <p>
              Sentinelle déduit le type de fraude, puis prévient les personnes choisies pour ce type dans Réglages, Équipe. À
              défaut, la personne concernée et les dirigeants. Si quelqu&apos;un est en congés, son responsable reçoit
              l&apos;alerte à sa place.
            </p>
            <H3>Ce qu&apos;il faut faire</H3>
            <p>
              L&apos;alerte ne montre pas un score&nbsp;: elle dit quoi faire, et pourquoi. Elle s&apos;affiche en tête du mail
              et dans «&nbsp;À traiter&nbsp;».
            </p>
            <figure className="rounded-r-2xl border-l-4 border-alert bg-alert-bg px-5 py-4">
              <p className="font-semibold text-alert">Ne payez pas cette facture pour l&apos;instant.</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-slate-900">
                <li>L&apos;adresse imite celle du fournisseur, à une lettre près.</li>
                <li>Cet IBAN n&apos;est pas celui que le fournisseur a certifié.</li>
              </ul>
              <p className="mt-3 text-[15px] font-semibold text-alert">Action&nbsp;: demander confirmation au fournisseur.</p>
              <figcaption className="sr-only">Exemple d&apos;alerte affichée en tête d&apos;un mail</figcaption>
            </figure>
            <p className="text-xl font-semibold leading-snug text-brand-900">
              On alerte, on ne bloque pas. Le mail reste là, le virement reste possible&nbsp;: vous décidez, en sachant.
            </p>
          </Step>

          <Step n={5} id="double-verification" tone="sky" title="La confirmation : demander au vrai fournisseur">
            <p>
              Un clic envoie la question au fournisseur, par son espace Sentinelle et jamais par l&apos;adresse du mail suspect.
              S&apos;il n&apos;a pas encore d&apos;espace, son contact connu peut répondre par un lien. La réponse tient en deux boutons.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-brand-900 p-5 text-white">
                <h3 className="text-lg font-semibold">«&nbsp;Ce n&apos;est pas nous&nbsp;»</h3>
                <ul className="mt-3 space-y-2 text-[15px] text-brand-100">
                  <li>La fraude est confirmée chez vous.</li>
                  <li>L&apos;IBAN et le domaine rejoignent la base de menaces.</li>
                  <li>Le fournisseur apprend qu&apos;on se fait passer pour lui.</li>
                  <li>Ses autres clients du réseau sont prévenus, sans savoir qui a signalé.</li>
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-lg font-semibold text-slate-900">«&nbsp;C&apos;est bien nous&nbsp;»</h3>
                <ul className="mt-3 space-y-2 text-[15px] text-slate-700">
                  <li>L&apos;alerte se ferme.</li>
                  <li>Sentinelle retient ce domaine et cet IBAN comme fiables pour ce fournisseur.</li>
                  <li>La prochaine facture passe sans alerte.</li>
                </ul>
              </div>
            </div>
            <p>
              Chaque entreprise qui répond protège toutes celles qui travaillent avec elle. Plus le réseau grandit, plus un faux
              se repère vite.
            </p>
          </Step>

      </ol>

          <Step id="telephone" tone="white" title="À savoir : valider une action sensible sur son téléphone">
            <p>
              Publier un RIB certifié, déclarer un IBAN ou créer une clé d&apos;accès&nbsp;: ces actions se confirment sur un
              téléphone déjà connecté à votre compte. Un pirate qui a volé votre mot de passe reste bloqué.
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <div className="rounded-xl border border-slate-300 bg-white px-6 py-4 text-center">
                <p className="text-sm text-slate-600">L&apos;ordinateur affiche</p>
                <p className="mt-1 font-mono text-4xl font-semibold tabular-nums text-brand-900">47</p>
              </div>
              <div className="rounded-[1.25rem] border-2 border-brand-900 bg-white px-6 py-4 text-center">
                <p className="text-sm text-slate-600">Vous tapez sur le téléphone</p>
                <p className="mt-1 flex justify-center gap-2 font-mono text-2xl font-semibold tabular-nums text-brand-900">
                  <span className="rounded border border-slate-300 px-2.5 py-1">4</span>
                  <span className="rounded border border-slate-300 px-2.5 py-1">7</span>
                </p>
              </div>
            </div>
            <p>
              Un simple «&nbsp;Accepter&nbsp;» ne suffit pas&nbsp;: il faut taper le code. Il expire en 2 minutes, accepte 3 essais
              et ne sert qu&apos;une fois, pour cette valeur précise. «&nbsp;Ce n&apos;est pas moi&nbsp;» refuse l&apos;action et
              la trace dans le journal.
            </p>
          </Step>

          <Step id="deja-paye" tone="sky" title="Si l'argent est déjà parti">
            <p>
              Chaque heure compte. Appelez votre banque tout de suite et demandez le «&nbsp;rappel des fonds&nbsp;». Portez
              plainte, puis prévenez votre assureur et votre expert-comptable.
            </p>
            <p>
              Sentinelle rassemble les preuves de l&apos;alerte pour la plainte et l&apos;assureur.{" "}
              <Link href="/guide/deja-paye" className="font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                Lire la marche à suivre complète
              </Link>
            </p>
          </Step>

      <section aria-labelledby="commencer" className="bg-brand-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <h2 id="commencer" className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
              Votre entreprise ne paie rien
            </h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-brand-100">
              Ceux qui vous connaissent déjà financent la protection&nbsp;: votre banque dès l&apos;ouverture du compte pro,
              votre expert-comptable pour ses clients, votre assureur pour éviter les sinistres. Si aucun n&apos;est encore
              partenaire, dites-nous lequel&nbsp;: nous le contactons.
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
              <li className="flex items-center gap-2"><Landmark aria-hidden className="h-4 w-4 text-brand-200" /> votre banque</li>
              <li className="flex items-center gap-2"><Calculator aria-hidden className="h-4 w-4 text-brand-200" /> votre expert-comptable</li>
              <li className="flex items-center gap-2"><Shield aria-hidden className="h-4 w-4 text-brand-200" /> votre assureur</li>
            </ul>
          </div>
          <div className="flex flex-col items-start gap-4">
            <HoverLink href="/signup" variant="light">
              <Building2 aria-hidden className="mr-2 h-4 w-4" />
              Mon entreprise veut être protégée
            </HoverLink>
            <Link
              href="/site#essai"
              className="font-semibold text-white underline underline-offset-4 hover:text-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Essayer la vérification d&apos;un IBAN ou d&apos;un mail
            </Link>
          </div>
        </div>
      </section>
      <NextSteps
        items={[
          { href: "/securite", title: "Sécurité et données", text: "Comment vos données sont protégées, et qui peut y accéder." },
          { href: "/connecteurs", title: "Connecteurs et API", text: "Ce que Sentinelle reçoit de vos outils, et ce qui est en construction." },
          { href: "/guide", title: "Que faire si… ?", text: "Les bons réflexes face à un faux RIB, une fraude au président ou un faux fournisseur." },
        ]}
      />
    </SiteShell>
  );
}
