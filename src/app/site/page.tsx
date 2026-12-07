import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Calculator, Check, Landmark, Shield } from "lucide-react";
import { Logo } from "@/components/logo";
import { FRAUD_STATS } from "@/core/site/fraud-stats";
import { BrandLogo, type BrandName } from "@/components/brand-logo";
import { MadeInFrance } from "@/components/made-in-france";
import { HowItWorks } from "@/components/site/how-it-works";
import { NetworkAnimation } from "@/components/site/network-animation";
import { SiteHeader } from "@/components/site/site-header";
import { Marquee } from "@/components/ui/marquee";
import { HoverLink } from "@/components/site/hover-link";

// La visite guidée vit sur l'instance de démonstration ; l'instance réelle y renvoie (DEMO_URL)
const DEMO_HREF = process.env.DEMO_MODE === "true" ? "/visite" : process.env.DEMO_URL ? `${process.env.DEMO_URL.replace(/\/$/, "")}/visite` : null;
import { TryIt } from "@/components/site/try-it";
import { LiveInbox } from "@/components/site/live-inbox";
import { Devices } from "@/components/site/devices";
import { IlluMail, IlluNetwork, IlluSimple } from "@/components/site/illustrations";

export const metadata: Metadata = {
  title: "Sentinelle : sachez à qui vous parlez et qui vous payez",
  description: "Le registre de confiance des entreprises, et la protection contre les faux RIB, la fraude au président et l'hameçonnage, directement dans votre messagerie.",
};

/**
 * SITE VITRINE (public, /site). Charte de la console : bleu nuit, Red Hat (Display, Text, Mono), aucun dégradé.
 * Une seule audace : la vérification en direct dans le hero. Le reste reste calme (une animation : la boîte de réception).
 * Fonds : hexagones du logo (sombre) et grille de points (clair). Images : vraies captures de l'app,
 * illustrations au trait dessinées pour Sentinelle. Aucun « partenaire » affiché sans accord.
 */
const SOURCES = ["Sirene (INSEE)", "Registre national des entreprises", "VIES", "Base Adresse Nationale", "BODACC"];
const TOOLS: { name: BrandName; label: string }[] = [
  { name: "google-gmail", label: "Gmail" }, { name: "microsoft-icon", label: "Microsoft 365" }, { name: "pennylane", label: "Pennylane" },
  { name: "cegid", label: "Cegid" }, { name: "ebp", label: "EBP" }, { name: "sage", label: "Sage" }, { name: "payfit", label: "PayFit" },
  { name: "lucca", label: "Lucca" }, { name: "sellsy", label: "Sellsy" }, { name: "axonaut", label: "Axonaut" },
];
const PROOFS = [
  { I: IlluSimple, t: "Trois minutes, avec le SIREN", d: "Votre banque peut même vous certifier dès l'ouverture du compte." },
  { I: IlluMail, t: "Le verdict avant de lire le mail", d: "Rien à installer ni à apprendre pour l'équipe : l'alerte dit quoi faire." },
  { I: IlluNetwork, t: "Le vrai partenaire confirme", d: "Chaque fraude déjouée protège tous les autres clients de ce fournisseur." },
];
// Seuls les chiffres qui concernent les TPE et PME (l'étude sur les ETI et grands groupes reste sur la connexion)
const STATS = FRAUD_STATS.filter((x) => x.source.startsWith("Cybermalveillance"));
const SITUATIONS = [
  { title: "J'ai reçu un nouveau RIB", action: "Le vérifier", href: "#essai", urgent: false },
  { title: "On me demande un virement urgent", action: "Les bons réflexes", href: "/guide/fraude-au-president", urgent: false },
  { title: "J'ai déjà payé", action: "Que faire maintenant", href: "/guide/deja-paye", urgent: true },
];
const PLANS = [
  { name: "Vérifié", price: "Gratuit", cta: "Créer ma page gratuite", href: "/signup", text: "Pour être reconnu par vos clients et fournisseurs.", items: ["Page entreprise certifiée", "Badge « Entreprise vérifiée »", "Répondre aux demandes de confirmation", "Alerte si l'on se fait passer pour vous"] },
  { name: "Protection", price: "Abonnement mensuel", cta: "Activer la protection", href: "/signup", text: "Pour ne plus payer un fraudeur.", items: ["Analyse des mails, IBAN et virements", "Double vérification entre entreprises", "Surveillance des domaines sosies", "Assistant et formations de l'équipe"], featured: true },
  { name: "Partenaires", price: "Sur devis", cta: "Équiper mes clients", href: "/signup?partenaire=1", text: "Banques, cabinets, assureurs.", items: ["Équiper vos clients par SIREN", "Attester identité et IBAN", "Vue d'ensemble, sans données sensibles", "API et marque blanche"] },
];

function H2({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`text-balance text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl ${className}`}>{children}</h2>;
}

export default function SitePage() {
  return (
    <div className="min-h-dvh bg-white text-slate-700">
      <a href="#contenu" className="sr-only z-50 rounded-md bg-white px-4 py-2 text-sm font-medium text-brand-800 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Aller au contenu
      </a>
      <SiteHeader />

      <main id="contenu" tabIndex={-1} className="outline-none">
        {/* Héros : la vérification en direct, tout de suite. Photo : à l'abri, même loin du bureau. */}
        <section id="essai" className="relative isolate scroll-mt-20 overflow-hidden bg-brand-900">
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
          <div className="mx-auto max-w-6xl px-6 pb-14 pt-14 lg:pb-20 lg:pt-20">
            <div className="max-w-xl text-white">
              <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-[54px]">Sachez à qui vous parlez et qui vous payez.</h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-brand-100">
                Faux RIB, faux dirigeant, faux fournisseur&nbsp;: <span translate="no">Sentinelle</span> vérifie avant que l&apos;argent ne parte, même quand vous n&apos;êtes pas là.
              </p>
              <div className="mt-8"><TryIt variant="hero" /></div>
              <p className="mt-6 text-sm text-brand-100">
                Gratuit pour votre entreprise.{" "}
                <Link href="/signup" className="font-semibold text-white underline underline-offset-4 hover:text-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Créer la page de mon entreprise</Link>
              </p>
            </div>
          </div>
        </section>

        {/* Que vous arrive-t-il ? Puis les chiffres, sobres et sourcés */}
        <section aria-labelledby="situations" className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto grid max-w-6xl divide-y divide-slate-200 px-6 md:grid-cols-[auto_1fr_1fr_1fr] md:divide-x md:divide-y-0">
            <h2 id="situations" className="flex items-center py-5 pr-8 text-base font-semibold text-brand-900">Que vous arrive-t-il&nbsp;?</h2>
            {SITUATIONS.map((s) => (
              <Link key={s.title} href={s.href} className="group block py-5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-700 md:px-6">
                <span className={`block font-semibold underline-offset-4 group-hover:underline ${s.urgent ? "text-red-700" : "text-slate-900"}`}>{s.title}</span>
                <span className="text-sm text-slate-600">{s.action}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Sources et outils */}
        <section aria-label="Sources et outils" className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl space-y-5 px-6 py-7">
            <dl className="grid gap-4 sm:grid-cols-2">
              {STATS.map((x) => (
                <div key={x.value} className="flex items-baseline gap-3">
                  <dt className="whitespace-nowrap text-2xl font-semibold tabular-nums tracking-tight text-brand-900">{x.value}</dt>
                  <dd className="text-sm text-slate-600">
                    {x.label}{" "}
                    <a href={x.href} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-slate-600 underline underline-offset-2 hover:text-slate-900">{x.source}<span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span></a>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-5 text-sm text-slate-600">
              <span className="font-semibold text-slate-900">Vérifié à la source&nbsp;:</span>
              {SOURCES.map((s) => <span key={s}>{s}</span>)}
              <span className="inline-flex items-center gap-1.5 rounded bg-[#000091] py-0.5 pl-1 pr-2 text-xs font-semibold text-white">
                <Image src="/logos/proconnect-logo.png" alt="" width={20} height={17} className="h-4 w-auto" /> ProConnect
              </span>
            </p>
            <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center">
              <span className="shrink-0 font-semibold text-slate-900">Se branche sur vos outils</span>
              <Marquee pauseOnHover className="min-w-0 flex-1 [--duration:28s] [--gap:0.75rem] p-0">
                {TOOLS.map((t) => (
                  <span key={t.name} className="flex items-center gap-2 rounded-md border border-slate-200 bg-white py-1.5 pl-1.5 pr-3">
                    <BrandLogo name={t.name} className="h-6 w-6" />
                    <span className="whitespace-nowrap font-medium text-slate-700">{t.label}</span>
                  </span>
                ))}
              </Marquee>
            </div>
          </div>
        </section>

        {/* Dans la boîte de réception : le seul moment animé de la page */}
        <section id="preuves" className="relative scroll-mt-20 overflow-hidden border-b border-brand-100 bg-brand-50">
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <H2>Chaque mail porte son verdict</H2>
              <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-600">
                Dans votre messagerie habituelle, votre équipe sait d&apos;un coup d&apos;œil quel mail est sûr et lequel ne doit pas être payé.
              </p>
            </div>
            <LiveInbox />
          </div>
          <div className="relative mx-auto max-w-6xl px-6 pb-16">
            <ul className="grid gap-10 border-t border-slate-200 pt-10 md:grid-cols-3">
              {PROOFS.map((p) => (
                <li key={p.t}>
                  <p.I />
                  <h3 className="mt-3 text-lg font-semibold text-slate-900">{p.t}</h3>
                  <p className="mt-1 max-w-xs text-[15px] leading-relaxed text-slate-600">{p.d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Ordinateur + téléphone */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <H2>Décider en un geste, valider sur son téléphone</H2>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">
              Publier un RIB ou créer une clé d&apos;accès se confirme en tapant sur le téléphone le code affiché à l&apos;écran. Un pirate qui a volé le mot de passe reste bloqué.
            </p>
          </div>
          <Devices />
        </section>

        {/* Comment ça marche */}
        <section id="fonctionnement" className="scroll-mt-20 bg-brand-900 text-white">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <h2 className="mx-auto max-w-3xl text-balance text-center text-3xl font-semibold tracking-tight text-white sm:text-4xl">Du mail reçu au bon réflexe</h2>
            <div className="mt-12"><HowItWorks dark /></div>
          </div>
        </section>

        {/* Le réseau */}
        <section id="reseau" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-end">
              <H2>« Ce n&apos;est pas nous. »</H2>
              <p className="text-lg leading-relaxed text-slate-600">
                Quand le vrai fournisseur dément un changement de RIB, tous ses clients sont prévenus en même temps.
              </p>
            </div>
            <div className="mt-10"><NetworkAnimation /></div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200 pt-6 text-[15px]">
              <span className="text-sm text-slate-600">Proposé par ceux qui connaissent déjà votre entreprise&nbsp;:</span>
              <span className="flex items-center gap-2 font-medium text-slate-900"><Landmark aria-hidden className="h-4 w-4 text-brand-700" /> votre banque</span>
              <span className="flex items-center gap-2 font-medium text-slate-900"><Calculator aria-hidden className="h-4 w-4 text-brand-700" /> votre expert-comptable</span>
              <span className="flex items-center gap-2 font-medium text-slate-900"><Shield aria-hidden className="h-4 w-4 text-brand-700" /> votre assureur</span>
            </div>
          </div>
        </section>

        {/* Tarifs */}
        <section id="tarifs" className="relative scroll-mt-20 overflow-hidden border-y border-brand-100 bg-brand-50">
          <div className="relative mx-auto max-w-6xl px-6 py-16">
            <H2>Gratuit pour être reconnu, payant pour être protégé</H2>
            <div className="mt-12 grid items-stretch gap-4 lg:grid-cols-3">
              {PLANS.map((p) => (
                <div key={p.name} className={`relative flex h-full flex-col rounded-xl p-7 ${p.featured ? "bg-brand-900 text-white lg:-my-3 lg:py-10" : "border border-slate-200 bg-white"}`}>
                  <h3 className={`flex items-center justify-between gap-3 text-base font-semibold ${p.featured ? "text-brand-100" : "text-brand-700"}`}>
                    {p.name}
                    {p.featured && <span className="rounded bg-white/15 px-2 py-0.5 text-xs font-medium text-white">Recommandé</span>}
                  </h3>
                  <p className={`mt-2 text-2xl font-semibold ${p.featured ? "text-white" : "text-slate-900"}`}>{p.price}</p>
                  <p className={`mt-1 text-sm ${p.featured ? "text-brand-100" : "text-slate-600"}`}>{p.text}</p>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                    {p.items.map((it) => <li key={it} className="flex gap-2"><Check aria-hidden className={`mt-0.5 h-4 w-4 shrink-0 ${p.featured ? "text-emerald-300" : "text-emerald-600"}`} /> {it}</li>)}
                  </ul>
                  <HoverLink href={p.href} variant={p.featured ? "light" : "dark"} size="sm" className="mt-7 w-full">{p.cta}</HoverLink>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Vibe Coding Arena II */}
        <section aria-label="Vibe Coding Arena II" className="bg-brand-900 text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-6 py-14 sm:flex-row">
            <Image src="/site/vca-ii.webp" alt="Vibe Coding Arena II" width={1406} height={944} className="h-28 w-auto" />
            <div>
              <p className="text-2xl font-semibold">Présenté à la Vibe Coding Arena II par le groupe BRUTECH</p>
              <p className="mt-2 max-w-xl text-brand-100">Conçu et livré en 32 heures.</p>
            </div>
            {DEMO_HREF && <HoverLink href={DEMO_HREF} variant="light" className="shrink-0 sm:ml-auto">Voir la démo</HoverLink>}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 pb-24 sm:pb-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-6 py-6 text-sm text-slate-600">
          <span translate="no"><Logo className="[&_img]:h-6 [&_span]:text-base" /></span>
          <nav aria-label="Pied de page" className="flex flex-wrap gap-x-6">
            {[["/guide", "Que faire si… ?"], ["/newsletter", "Le mois de la fraude"], ["/login", "Se connecter"], ["/mentions-legales", "Mentions légales"], ["/confidentialite", "Confidentialité"]].map(([href, label]) => (
              <Link key={href} href={href} className="inline-flex min-h-11 items-center hover:text-slate-900 hover:underline">{label}</Link>
            ))}
          </nav>
          <MadeInFrance className="ml-auto" />
        </div>
      </footer>
    </div>
  );
}
