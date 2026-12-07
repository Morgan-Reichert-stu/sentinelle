import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Calculator, Landmark, Shield } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { Alveole, Faq, HexList, NextSteps, Section, SectionTitle } from "@/components/site/kit";
import { HoverLink } from "@/components/site/hover-link";
import { TryIt } from "@/components/site/try-it";
import { LiveInbox } from "@/components/site/live-inbox";
import { Devices } from "@/components/site/devices";
import { HowItWorks } from "@/components/site/how-it-works";
import { NetworkFlow } from "@/components/site/network-animation";
import { IlluMail, IlluNetwork, IlluSimple } from "@/components/site/illustrations";
import { ProofStrip } from "@/components/site/home/proof-strip";
import { MoreLink } from "@/components/site/home/more-link";
import { HeroCells, NetworkCells, ToolsFlow, ToolsFlowVertical, WhoPays } from "@/components/site/home/diagrams";

export const metadata: Metadata = {
  title: { absolute: "Sentinelle : ne payez plus jamais un escroc" },
  description: "Faux RIB, faux patron, faux fournisseur : Sentinelle les repère avant le virement. Gratuit pour les TPE et PME, conçu en France.",
};

// La visite guidée vit sur l'instance de démonstration ; l'instance réelle y renvoie (DEMO_URL)
const DEMO_HREF = process.env.DEMO_MODE === "true" ? "/visite" : process.env.DEMO_URL ? `${process.env.DEMO_URL.replace(/\/$/, "")}/visite` : null;

/**
 * SITE VITRINE (public, /site). Identité : docs/IDENTITE-DE-MARQUE.md ; kit : src/components/site/kit.tsx.
 * Une seule audace : la vérification en direct dans le hero. Un seul moment animé : la boîte de réception.
 * Règles de l'équipe : AUCUNE donnée fictive ni exemple de la démo ; seulement ce qui existe ou est en construction ;
 * l'entreprise ne paie jamais ; jamais « hébergé en France ».
 * Ancres utilisées par la barre : #essai, #preuves, #fonctionnement, #reseau, #tarifs.
 */
const SITUATIONS = [
  { title: "J'ai reçu un nouveau RIB", action: "Le vérifier ici", href: "#essai", urgent: false },
  { title: "On me demande un virement urgent", action: "Les bons réflexes", href: "/guide/fraude-au-president", urgent: false },
  { title: "J'ai déjà payé", action: "Que faire maintenant", href: "/guide/deja-paye", urgent: true },
];

const PROOFS = [
  { I: IlluSimple, t: "Une inscription guidée par le SIREN", d: "Les registres officiels remplissent la fiche. Votre banque ou votre cabinet peut attester le reste." },
  { I: IlluMail, t: "Un verdict, une raison, une action", d: "L'alerte dit ce qui cloche et quoi faire. Elle va à la personne qui doit agir." },
  { I: IlluNetwork, t: "Le vrai partenaire confirme", d: "Chaque fraude déjouée protège les autres clients de ce fournisseur." },
];

/**
 * Modèle (décision de l'équipe) : l'entreprise ne paie jamais. Sa banque, son expert-comptable ou son assureur
 * l'équipent et financent la protection, parce que chaque fraude évitée leur évite aussi un sinistre ou un litige.
 */
const PLANS = [
  { name: "Votre entreprise", price: "Gratuit", cta: "Créer la page de mon entreprise", href: "/signup", text: "Toujours gratuit pour les TPE et PME, protection comprise.", items: ["Page entreprise certifiée et badge à poser sur son site", "Analyse des mails, IBAN et factures reçus", "Confirmation par le vrai fournisseur", "Alerte si quelqu'un se fait passer pour vous"], featured: true },
  { name: "Expert-comptable", price: "Sur devis", cta: "Équiper mes clients", href: "/signup?partenaire=1", text: "Vous équipez votre portefeuille de clients.", items: ["Équiper vos clients par leur SIREN", "Attester l'identité et le dirigeant", "Vue d'ensemble, sans mails ni IBAN", "Vos clients protégés entre eux"] },
  { name: "Banque ou assureur", price: "Sur devis", cta: "Découvrir l'offre partenaires", href: "/partenaires-reseau", text: "Vous financez la protection de vos clients professionnels.", items: ["Certifier dès l'ouverture du compte pro", "Attester l'IBAN de vos clients", "Moins de sinistres de fraude", "API pour vos outils"] },
];

/** Les objections d'un dirigeant, avec des réponses vérifiées dans le code et les pages Connecteurs, Sécurité, Confidentialité. */
const FAQ = [
  {
    q: "Qui paie ?",
    text: "Pas vous. Sentinelle est gratuit pour les TPE et PME, protection comprise. Votre banque, votre expert-comptable ou votre assureur vous équipe : une fraude évitée chez vous leur évite aussi un sinistre ou un litige.",
    a: (
      <p>
        Pas vous. Sentinelle est gratuit pour les TPE et PME, protection comprise. Votre banque, votre expert-comptable ou votre assureur vous
        équipe&nbsp;: une fraude évitée chez vous leur évite aussi un sinistre ou un litige. <a href="#tarifs" className="font-medium text-brand-700 underline underline-offset-2">Voir les tarifs</a>
      </p>
    ),
  },
  {
    q: "Lisez-vous mes mails ?",
    text: "Sentinelle analyse seulement les mails qu'on lui transmet, en lecture seule : expéditeur, objet, texte et en-têtes d'authentification. Il ne peut ni envoyer, ni supprimer, ni déplacer un mail. Aujourd'hui, les mails arrivent par l'API publique : il n'existe pas encore de connecteur direct pour une messagerie.",
    a: (
      <p>
        Sentinelle analyse seulement les mails qu&apos;on lui transmet, en lecture seule&nbsp;: expéditeur, objet, texte et en-têtes
        d&apos;authentification. Il ne peut ni envoyer, ni supprimer, ni déplacer un mail. Aujourd&apos;hui, les mails arrivent par
        l&apos;API publique&nbsp;: il n&apos;existe pas encore de connecteur direct pour une messagerie.{" "}
        <Link href="/connecteurs" className="font-medium text-brand-700 underline underline-offset-2">Voir les connecteurs</Link>
      </p>
    ),
  },
  {
    q: "Sentinelle bloque-t-il mes paiements ?",
    text: "Non. Sentinelle alerte, il ne bloque jamais. L'alerte explique ce qui cloche et l'action à faire. La décision reste la vôtre.",
    a: <p>Non. Sentinelle alerte, il ne bloque jamais. L&apos;alerte explique ce qui cloche et l&apos;action à faire. La décision reste la vôtre.</p>,
  },
  {
    q: "Mes données sont-elles revendues ?",
    text: "Non. Pas de publicité, pas de revente, pas de traceur publicitaire. Vos données servent seulement à prévenir la fraude. La base de données des comptes est hébergée dans l'Union européenne, à Francfort.",
    a: (
      <p>
        Non. Pas de publicité, pas de revente, pas de traceur publicitaire. Vos données servent seulement à prévenir la fraude. La base de
        données des comptes est hébergée dans l&apos;Union européenne, à Francfort.{" "}
        <Link href="/securite" className="font-medium text-brand-700 underline underline-offset-2">Sécurité et données</Link>
      </p>
    ),
  },
  {
    q: "J'ai déjà payé. Que faire ?",
    text: "Appelez votre banque tout de suite et demandez un « rappel des fonds » : chaque heure compte. Puis portez plainte et signalez l'arnaque sur Cybermalveillance.gouv.fr. Le guide détaille chaque étape.",
    a: (
      <p>
        Appelez votre banque tout de suite et demandez un «&nbsp;rappel des fonds&nbsp;»&nbsp;: chaque heure compte. Puis portez plainte et
        signalez l&apos;arnaque sur Cybermalveillance.gouv.fr.{" "}
        <Link href="/guide/deja-paye" className="font-medium text-brand-700 underline underline-offset-2">Le guide, étape par étape</Link>
      </p>
    ),
  },
];

export default function SitePage() {
  return (
    <SiteShell>
      {/* Héros : la vérification en direct, tout de suite. Photo : à l'abri, même loin du bureau. */}
      <section id="essai" aria-labelledby="titre" className="relative isolate scroll-mt-20 overflow-hidden bg-brand-900">
        <Image
          src="/site/hero-parapluie.webp"
          alt=""
          fill
          priority
          sizes="(min-width: 1280px) 70vw, (min-width: 768px) 56vw, 100vw"
          className="-z-20 object-cover object-[50%_25%] md:left-auto! md:right-0 md:w-[60%]! md:object-[30%_22%] md:[mask-image:linear-gradient(to_right,transparent,black_40%)] xl:w-[72%]! xl:object-[50%_22%] xl:[mask-image:linear-gradient(to_right,transparent,black_35%)]"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-brand-900/80 md:hidden" />
        <div aria-hidden className="absolute inset-y-0 left-0 -z-10 hidden w-1/2 bg-gradient-to-r from-brand-900/60 to-transparent md:block" />
        {/* Alvéoles du logo en filigrane, côté texte, sans gêner la lecture */}
        <HeroCells className="pointer-events-none absolute inset-y-0 left-0 -z-10 hidden h-full w-auto lg:block" />
        <div className="mx-auto max-w-6xl px-6 pb-14 pt-14 lg:pb-20 lg:pt-20">
          <div className="max-w-xl text-white">
            <h1 id="titre" className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-[54px]">Ne payez plus jamais un escroc.</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-brand-100">
              Faux RIB, faux patron, faux fournisseur&nbsp;: <span translate="no">Sentinelle</span> les repère avant le virement. Conçu en France pour les TPE et PME.
            </p>
            <div className="mt-9"><TryIt variant="hero" /></div>
          </div>
        </div>
      </section>

      {/* Que vous arrive-t-il ? Trois entrées directes */}
      <section aria-labelledby="situations" className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl divide-y divide-slate-200 px-6 md:grid-cols-[auto_1fr_1fr_1fr] md:divide-x md:divide-y-0">
          <h2 id="situations" className="flex items-center py-5 pr-8 text-base font-semibold text-brand-900">Que vous arrive-t-il&nbsp;?</h2>
          {SITUATIONS.map((s) => (
            <Link key={s.title} href={s.href} className="group flex items-start gap-3 py-5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-700 md:px-6">
              <Alveole tone={s.urgent ? "beacon" : "brand"} outline={!s.urgent} className="mt-1 h-4 w-3.5" />
              <span>
                <span className={`block font-semibold underline-offset-4 group-hover:underline ${s.urgent ? "text-alert" : "text-slate-900"}`}>{s.title}</span>
                <span className="text-sm text-slate-600">{s.action}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Rassurance : seulement des faits vérifiables */}
      <ProofStrip />

      {/* Le verdict : le seul moment animé de la page */}
      <Section id="preuves" labelledBy="preuves-titre">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <SectionTitle id="preuves-titre" title="Chaque mail analysé porte son verdict" lead="Votre équipe sait d'un coup d'œil quel mail est sûr, et lequel ne doit surtout pas être payé. Avec la raison, en français clair." />
            <MoreLink href="/comment-ca-marche" className="mt-6">En savoir plus&nbsp;: comment ça marche</MoreLink>
          </div>
          <LiveInbox />
        </div>
        <ul className="mt-14 grid gap-10 border-t border-slate-200 pt-10 md:grid-cols-3">
          {PROOFS.map((p) => (
            <li key={p.t}>
              <p.I />
              <h3 className="mt-3 text-lg font-semibold text-slate-900">{p.t}</h3>
              <p className="mt-1 max-w-xs leading-relaxed text-slate-600">{p.d}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* Comment ça marche */}
      <Section id="fonctionnement" tone="night" labelledBy="fonctionnement-titre">
        <SectionTitle id="fonctionnement-titre" dark center title="Du mail reçu au bon réflexe" lead="Les outils observent, les règles jugent, l'assistant explique. Le même mail donne toujours le même score." />
        <div className="mt-12"><HowItWorks dark /></div>
        <div className="mt-10 text-center">
          <MoreLink href="/comment-ca-marche" dark>Tout le parcours, étape par étape</MoreLink>
        </div>
      </Section>

      {/* Le réseau */}
      <Section id="reseau" labelledBy="reseau-titre">
        <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <SectionTitle id="reseau-titre" title="« Ce n'est pas nous. »" lead="Quand le vrai fournisseur dément un changement de RIB, ses autres clients sont prévenus tout de suite. Chaque membre protège les autres." />
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px]">
              <span className="w-full text-sm text-slate-600">Proposé par ceux qui connaissent déjà votre entreprise&nbsp;:</span>
              <span className="flex items-center gap-2 font-medium text-slate-900"><Landmark aria-hidden className="h-4 w-4 text-brand-700" /> votre banque</span>
              <span className="flex items-center gap-2 font-medium text-slate-900"><Calculator aria-hidden className="h-4 w-4 text-brand-700" /> votre expert-comptable</span>
              <span className="flex items-center gap-2 font-medium text-slate-900"><Shield aria-hidden className="h-4 w-4 text-brand-700" /> votre assureur</span>
            </div>
          </div>
          <NetworkCells className="mx-auto h-auto w-full max-w-md" />
        </div>
        <div className="mt-12"><NetworkFlow /></div>
        <div className="mt-8 flex flex-wrap gap-x-8">
          <MoreLink href="/partenaires-reseau">En savoir plus&nbsp;: le réseau et ses partenaires</MoreLink>
          <MoreLink href="/observatoire">Les arnaques les plus courantes</MoreLink>
        </div>
      </Section>

      {/* Sécurité du compte et branchement aux outils */}
      <Section tone="sky" labelledBy="securite-titre">
        {/* Sous-grille : titres, cartes et liens alignés d'une colonne à l'autre (mêmes hauteurs, mêmes lignes) */}
        <div className="grid gap-14 lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto] lg:gap-x-16 lg:gap-y-8">
          <div className="flex flex-col gap-8 lg:row-span-3 lg:grid lg:grid-rows-subgrid">
            <SectionTitle as="h2" id="securite-titre" title="Valider sur son téléphone" lead="Publier un RIB ou créer une clé d'accès se confirme en tapant sur le téléphone le code affiché à l'écran. Un pirate qui a volé le mot de passe reste bloqué." />
            <div className="flex items-center justify-center rounded-2xl bg-white p-6"><Devices /></div>
            <MoreLink href="/securite" className="self-start justify-self-start">En savoir plus&nbsp;: sécurité et données</MoreLink>
          </div>
          <div className="flex flex-col gap-8 lg:row-span-3 lg:grid lg:grid-rows-subgrid">
            <SectionTitle as="h2" id="outils-titre" title="Branché sur vos outils" lead="Votre comptabilité, vos factures ou votre CRM envoient leurs événements par l'API publique. Ce qui demande votre attention arrive dans « À traiter »." />
            <div className="flex items-center justify-center rounded-2xl bg-white p-6">
              <ToolsFlow className="hidden h-auto w-full sm:block" />
              <ToolsFlowVertical className="mx-auto h-auto w-full max-w-[300px] sm:hidden" />
            </div>
            <MoreLink href="/connecteurs" className="self-start justify-self-start">En savoir plus&nbsp;: ce qui est disponible, ce qui arrive</MoreLink>
          </div>
        </div>
      </Section>

      {/* Tarifs : l'entreprise ne paie jamais */}
      <Section id="tarifs" labelledBy="tarifs-titre">
        <div className="grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
          <SectionTitle id="tarifs-titre" title="Gratuit pour votre entreprise" lead="Vous ne payez rien. Votre banque, votre expert-comptable ou votre assureur vous équipe : une fraude évitée chez vous leur évite aussi un sinistre ou un litige." />
          <WhoPays className="mx-auto h-auto w-full max-w-md" />
        </div>
        <div className="mt-12 grid items-stretch gap-4 lg:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.name} className={`relative flex h-full flex-col rounded-xl p-7 ${p.featured ? "bg-brand-900 text-white lg:-my-3 lg:py-10" : "border border-slate-200 bg-white"}`}>
              <h3 className={`text-base font-semibold ${p.featured ? "text-brand-100" : "text-brand-700"}`}>{p.name}</h3>
              <p className={`mt-2 text-2xl font-semibold ${p.featured ? "text-white" : "text-slate-900"}`}>{p.price}</p>
              <p className={`mt-1 text-sm ${p.featured ? "text-brand-100" : "text-slate-600"}`}>{p.text}</p>
              <HexList items={p.items} dark={p.featured} className="mt-6 flex-1 text-sm" />
              <HoverLink href={p.href} variant={p.featured ? "light" : "dark"} className="mt-7 w-full">{p.cta}</HoverLink>
            </div>
          ))}
        </div>
        <MoreLink href="/partenaires-reseau" className="mt-8">En savoir plus&nbsp;: l&apos;offre des banques, cabinets et assureurs</MoreLink>
      </Section>

      {/* Questions fréquentes */}
      <Section id="faq" tone="sky" labelledBy="faq-titre" narrow>
        <SectionTitle id="faq-titre" title="Questions fréquentes" lead="Les réponses aux questions que se posent les dirigeants avant de commencer." />
        <div className="mt-8"><Faq id="questions-frequentes" items={FAQ} /></div>
        <MoreLink href="/questions" className="mt-6">Toutes les questions</MoreLink>
      </Section>

      {/* Ça avance : nouveautés + Vibe Coding Arena II, sobre */}
      <section aria-labelledby="nouveautes-titre" className="bg-brand-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-2 md:gap-16">
          <div>
            <h2 id="nouveautes-titre" className="text-balance text-2xl font-semibold tracking-tight">Dernières nouveautés</h2>
            <p className="mt-3 max-w-md leading-relaxed text-brand-100">
              Sentinelle évolue en continu. Voyez ce qui vient d&apos;arriver, et ce qui est en construction.
            </p>
            <MoreLink href="/nouveautes" dark className="mt-4">Voir les nouveautés</MoreLink>
          </div>
          <div className="flex flex-col gap-5 border-t border-white/15 pt-8 sm:flex-row sm:items-center md:border-l md:border-t-0 md:pl-16 md:pt-0">
            <Image src="/site/vca-ii.webp" alt="Vibe Coding Arena II" width={1406} height={944} className="h-16 w-auto self-start sm:self-center" />
            <div>
              <p className="font-semibold">Présenté à la Vibe Coding Arena II par le groupe BRUTECH</p>
              <p className="mt-1 text-sm text-brand-100">Conçu et livré en 32 heures.</p>
              {DEMO_HREF && <MoreLink href={DEMO_HREF} dark className="mt-2">Voir la démo</MoreLink>}
            </div>
          </div>
        </div>
      </section>

      <NextSteps
        items={[
          { href: "/comment-ca-marche", title: "Comment ça marche", text: "De l'inscription à l'alerte, chaque étape expliquée." },
          { href: "/guide", title: "Que faire si… ?", text: "Les bons réflexes face à chaque arnaque, en quelques minutes." },
          { href: "/partenaires-reseau", title: "Banques, cabinets, assureurs", text: "Équiper vos clients et les protéger entre eux." },
        ]}
      />
    </SiteShell>
  );
}
