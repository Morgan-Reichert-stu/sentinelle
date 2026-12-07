import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, Calculator, ClipboardCheck, Handshake, Landmark, Shield } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { Alveole, Faq, HexList, NextSteps, Section, SectionTitle, StatusBadge } from "@/components/site/kit";
import { HoverLink } from "@/components/site/hover-link";
import { TryIt } from "@/components/site/try-it";
import { LiveInbox } from "@/components/site/live-inbox";
import { HowItWorks } from "@/components/site/how-it-works";
import { NetworkFlow } from "@/components/site/network-animation";
import { IlluMail, IlluNetwork, IlluSimple } from "@/components/site/illustrations";
import { ProofStrip } from "@/components/site/home/proof-strip";
import { MoreLink } from "@/components/site/home/more-link";
import { HeroCells } from "@/components/site/home/diagrams";
import { SceneConnecteurs, SceneDoubleVerif, SceneReseau, SceneValidation } from "@/components/illustrations/scenes";

export const metadata: Metadata = {
  title: { absolute: "Sentinelle : ne payez plus jamais un escroc" },
  description: "Faux RIB, fraude au président, faux fournisseur : Sentinelle les repère avant le virement. Gratuit pour les TPE et PME, conçu en France.",
};

/**
 * SITE VITRINE (public, /site). Identité : docs/IDENTITE-DE-MARQUE.md ; kit : src/components/site/kit.tsx.
 * Une seule audace : la vérification en direct dans le hero. Un seul moment animé : la boîte de réception.
 * Règles de l'équipe : AUCUNE donnée fictive ni exemple de la démo ; seulement ce qui existe ou est en construction ;
 * l'entreprise ne paie jamais ; jamais « hébergé en France ».
 * Ancres utilisées ailleurs : #essai, #tarifs (toujours visibles, mobile compris).
 * Mobile : page raccourcie (hero, réassurance, verdict, réseau, gratuit) ; les sections de détail sont remplacées par des liens.
 * Honnêteté : pas encore de connecteur direct de messagerie ; on met en avant ce qui marche sans rien brancher.
 */
const SITUATIONS = [
  { title: "J'ai reçu un nouveau RIB", action: "Le vérifier ici", href: "#essai", urgent: false },
  { title: "On me demande un virement urgent", action: "Les bons réflexes", href: "/guide/fraude-au-president", urgent: false },
  { title: "J'ai déjà payé", action: "Que faire maintenant", href: "/guide/deja-paye", urgent: true },
];

/** Ce qui marche aujourd'hui, sans rien brancher (vérifié dans le code : /api/try, /reseau, /confirmer). */
const READY_NOW = [
  { I: ClipboardCheck, t: "Vérifier un IBAN ou un mail", d: "Collez-le en haut de cette page ou dans votre espace. Réponse immédiate, sans compte." },
  { I: BadgeCheck, t: "Une page entreprise certifiée", d: "Vos partenaires retrouvent votre vraie identité et votre vrai IBAN." },
  { I: Handshake, t: "La confirmation par le vrai fournisseur", d: "Un doute sur une demande ? Posez la question au fournisseur, en un clic." },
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
  { name: "Votre entreprise", price: "Gratuit", cta: "Mon entreprise veut être protégée", href: "/signup", text: "Toujours gratuit pour les TPE et PME, protection comprise. Votre banque, votre cabinet ou votre assureur vous inscrit.", items: ["Page entreprise certifiée et badge à poser sur son site", "Vérification des IBAN, mails et factures", "Confirmation par le vrai fournisseur", "Alerte si quelqu'un se fait passer pour vous"], featured: true },
  { name: "Expert-comptable", price: "Sur devis", cta: "Équiper mes clients", href: "/signup/partenaire", text: "Vous équipez votre portefeuille de clients.", items: ["Équiper vos clients par leur SIREN", "Attester l'identité et le dirigeant", "Vue d'ensemble, sans mails ni IBAN", "Vos clients protégés entre eux"] },
  { name: "Banque ou assureur", price: "Sur devis", cta: "Découvrir l'offre partenaires", href: "/partenaires-reseau", text: "Vous financez la protection de vos clients professionnels.", items: ["Certifier dès l'ouverture du compte pro", "Attester l'IBAN de vos clients", "Moins de sinistres de fraude", "API pour vos outils"] },
];

/** Les objections d'un dirigeant, avec des réponses vérifiées dans le code et les pages Connecteurs, Sécurité, Confidentialité. */
const FAQ = [
  {
    q: "Qui paie ?",
    text: "Pas vous. Sentinelle est gratuit pour les TPE et PME, protection comprise. Ce sont les banques, les experts-comptables et les assureurs qui financent : une fraude évitée chez leurs clients leur évite aussi un sinistre ou un litige.",
    a: (
      <p>
        Pas vous. Sentinelle est gratuit pour les TPE et PME, protection comprise. Ce sont les banques, les experts-comptables et les
        assureurs qui financent&nbsp;: une fraude évitée chez leurs clients leur évite aussi un sinistre ou un litige. <a href="#tarifs" className="font-medium text-brand-700 underline underline-offset-2">Voir les tarifs</a>
      </p>
    ),
  },
  {
    q: "Et si ma banque n'est pas partenaire ?",
    text: "Sentinelle s'obtient par votre banque, votre expert-comptable ou votre assureur : il vous connaît déjà, son attestation remplace les pièces d'identité. S'il n'est pas encore partenaire, dites-nous lequel : nous le contactons et vous prévenons. Votre entreprise ne paie jamais.",
    a: (
      <p>
        Sentinelle s&apos;obtient par votre banque, votre expert-comptable ou votre assureur&nbsp;: il vous connaît déjà, son attestation
        remplace les pièces d&apos;identité. S&apos;il n&apos;est pas encore partenaire, <a href="/signup" className="font-medium text-brand-700 underline underline-offset-2">dites-nous lequel</a>&nbsp;:
        nous le contactons et vous prévenons. Votre entreprise ne paie jamais.
      </p>
    ),
  },
  {
    q: "Lisez-vous mes mails ?",
    text: "Sentinelle ne lit que ce qu'on lui transmet, sans rien pouvoir modifier : l'expéditeur, l'objet et le texte. Il ne peut ni envoyer, ni supprimer, ni déplacer un mail. Il ne se branche pas encore directement sur votre messagerie : aujourd'hui, vous collez une adresse ou un IBAN à vérifier, ou votre logiciel connecté les transmet.",
    a: (
      <p>
        Sentinelle ne lit que ce qu&apos;on lui transmet, sans rien pouvoir modifier&nbsp;: l&apos;expéditeur, l&apos;objet et le texte.
        Il ne peut ni envoyer, ni supprimer, ni déplacer un mail. Il ne se branche pas encore directement sur votre messagerie&nbsp;:
        aujourd&apos;hui, vous collez une adresse ou un IBAN à vérifier, ou votre logiciel connecté les transmet.{" "}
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
              Faux RIB, fraude au président, faux fournisseur&nbsp;: <span translate="no">Sentinelle</span> les repère avant le virement. Conçu en France pour les TPE et PME.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white">
              <Alveole tone="white" className="h-3 w-2.5" /> Gratuit pour votre entreprise
            </p>
            <div className="mt-7"><TryIt variant="hero" /></div>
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
        <SectionTitle id="preuves-titre" title="Un verdict clair, avec la raison" />
        <div className="mt-8 grid items-stretch gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div className="flex flex-col">
            {/* Honnêteté : pas encore de branchement direct sur la messagerie ; ce qui marche sans rien brancher */}
            <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="font-semibold text-slate-900">Dès aujourd&apos;hui, sans rien brancher</h3>
              <ul className="mt-3 space-y-3">
                {READY_NOW.map((r) => (
                  <li key={r.t} className="flex gap-3">
                    <r.I aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                    <span className="text-[15px] leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">{r.t}.</span> {r.d}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 text-[15px] text-slate-700">
                <StatusBadge status="building" /> Branchement direct sur votre messagerie. D&apos;ici là, votre logiciel de comptabilité ou de factures peut transmettre les IBAN et les factures.
              </p>
            </div>
          </div>
          <LiveInbox />
        </div>
        <MoreLink href="/comment-ca-marche" className="mt-6">En savoir plus&nbsp;: comment ça marche</MoreLink>
        <ul className="mt-14 hidden gap-10 border-t border-slate-200 pt-10 md:grid md:grid-cols-3">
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
      <Section id="fonctionnement" tone="night" labelledBy="fonctionnement-titre" className="hidden md:block">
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
          <SceneDoubleVerif className="mx-auto h-auto w-full max-w-md" />
        </div>
        <div className="mt-12 hidden md:block"><NetworkFlow /></div>
        <div className="mt-8 flex flex-wrap gap-x-8">
          <MoreLink href="/partenaires-reseau">En savoir plus&nbsp;: le réseau et ses partenaires</MoreLink>
          <MoreLink href="/observatoire">Les arnaques les plus courantes</MoreLink>
        </div>
      </Section>

      {/* Sécurité du compte et branchement aux outils */}
      <Section tone="sky" labelledBy="securite-titre" className="hidden md:block">
        {/* Sous-grille : titres, cartes et liens alignés d'une colonne à l'autre (mêmes hauteurs, mêmes lignes) */}
        <div className="grid gap-14 lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto] lg:gap-x-16 lg:gap-y-8">
          <div className="flex flex-col gap-8 lg:row-span-3 lg:grid lg:grid-rows-subgrid">
            <SectionTitle as="h2" id="securite-titre" title="Valider sur son téléphone" lead="Publier un RIB ou créer une clé d'accès se confirme en tapant sur le téléphone le code affiché à l'écran. Un pirate qui a volé le mot de passe reste bloqué." />
            <div className="flex items-center justify-center"><SceneValidation className="h-auto w-full" /></div>
            <MoreLink href="/securite" className="self-start justify-self-start">En savoir plus&nbsp;: sécurité et données</MoreLink>
          </div>
          <div className="flex flex-col gap-8 lg:row-span-3 lg:grid lg:grid-rows-subgrid">
            <SectionTitle as="h2" id="outils-titre" title="Branché sur vos outils" lead="Votre logiciel de comptabilité, de factures ou de gestion clients peut transmettre à Sentinelle chaque nouvel IBAN et chaque facture. Ce qui demande votre attention arrive dans « À traiter »." />
            <div className="flex items-center justify-center">
              <SceneConnecteurs className="h-auto w-full" />
            </div>
            <MoreLink href="/connecteurs" className="self-start justify-self-start">En savoir plus&nbsp;: ce qui est disponible, ce qui arrive</MoreLink>
          </div>
        </div>
      </Section>

      {/* Tarifs : l'entreprise ne paie jamais */}
      <Section id="tarifs" labelledBy="tarifs-titre">
        <div className="grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
          <SectionTitle id="tarifs-titre" title="Gratuit pour votre entreprise" lead="Vous ne payez rien, même si votre banque n'est pas encore partenaire. Ce sont les banques, les experts-comptables et les assureurs qui financent : une fraude évitée chez leurs clients leur évite aussi un sinistre ou un litige." />
          <SceneReseau className="mx-auto hidden h-auto w-full max-w-md md:block" />
        </div>
        <div className="mt-12 grid items-stretch gap-4 lg:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.name} className={`relative h-full flex-col rounded-xl p-7 ${p.featured ? "flex bg-brand-900 text-white lg:-my-3 lg:py-10" : "hidden border border-slate-200 bg-white md:flex"}`}>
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
      <Section id="faq" tone="sky" labelledBy="faq-titre" narrow className="hidden md:block">
        <SectionTitle id="faq-titre" title="Questions fréquentes" lead="Les réponses aux questions que se posent les dirigeants avant de commencer." />
        <div className="mt-8"><Faq id="questions-frequentes" items={FAQ} /></div>
        <MoreLink href="/questions" className="mt-6">Toutes les questions</MoreLink>
      </Section>

      {/* Mobile : les sections de détail sont remplacées par ces liens (page deux fois plus courte) */}
      <nav aria-labelledby="plus-loin" className="border-t border-slate-200 bg-brand-50 md:hidden">
        <div className="px-6 py-10">
          <h2 id="plus-loin" className="text-xl font-semibold text-slate-900">Pour aller plus loin</h2>
          <ul className="mt-4 divide-y divide-brand-100">
            {[
              ["/comment-ca-marche", "Comment ça marche, étape par étape"],
              ["/guide", "Que faire si… ? Les bons réflexes"],
              ["/partenaires-reseau", "Banques, cabinets, assureurs"],
              ["/securite", "Sécurité et données"],
              ["/connecteurs", "Brancher vos outils"],
              ["/questions", "Questions fréquentes"],
              ["/nouveautes", "Nouveautés"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="flex min-h-12 items-center font-medium text-brand-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">{label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Ça avance : un lien vers le journal, sans compteur */}
      <section aria-labelledby="nouveautes-titre" className="hidden bg-brand-900 text-white md:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-12">
          <div>
            <h2 id="nouveautes-titre" className="text-balance text-2xl font-semibold tracking-tight">Dernières nouveautés</h2>
            <p className="mt-2 max-w-xl leading-relaxed text-brand-100">
              Ce qui vient d&apos;arriver, daté, et ce qui est encore en construction.
            </p>
          </div>
          <MoreLink href="/nouveautes" dark>Voir les nouveautés</MoreLink>
        </div>
      </section>

      <div className="hidden md:block">
      <NextSteps
        items={[
          { href: "/comment-ca-marche", title: "Comment ça marche", text: "De l'inscription à l'alerte, chaque étape expliquée." },
          { href: "/guide", title: "Que faire si… ?", text: "Les bons réflexes face à chaque arnaque, en quelques minutes." },
          { href: "/partenaires-reseau", title: "Banques, cabinets, assureurs", text: "Équiper vos clients et les protéger entre eux." },
        ]}
      />
      </div>
    </SiteShell>
  );
}
