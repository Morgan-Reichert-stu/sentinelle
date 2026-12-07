import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calculator, Check, Landmark, Shield } from "lucide-react";
import { Logo } from "@/components/logo";
import { FRAUD_STATS } from "@/core/site/fraud-stats";
import { BrandLogo, type BrandName } from "@/components/brand-logo";
import { MadeInFrance } from "@/components/made-in-france";
import { Reveal } from "@/components/site/reveal";
import { HowItWorks } from "@/components/site/how-it-works";
import { NetworkAnimation } from "@/components/site/network-animation";
import { SiteHeader } from "@/components/site/site-header";
import { Marquee } from "@/components/ui/marquee";
import Aurora from "@/components/Aurora";
import { HoverLink } from "@/components/site/hover-link";

// La visite guidée vit sur l'instance de démonstration ; l'instance réelle y renvoie (DEMO_URL)
const DEMO_HREF = process.env.DEMO_MODE === "true" ? "/visite" : process.env.DEMO_URL ? `${process.env.DEMO_URL.replace(/\/$/, "")}/visite` : null;
import { TryIt } from "@/components/site/try-it";
import { LiveInbox } from "@/components/site/live-inbox";
import { Devices } from "@/components/site/devices";
import { IlluAction, IlluMail, IlluNetwork, IlluShop, IlluSimple } from "@/components/site/illustrations";

export const metadata: Metadata = {
  title: "Sentinelle : sachez à qui vous parlez et qui vous payez",
  description: "Le registre de confiance des entreprises, et la protection contre les faux RIB, la fraude au président et l'hameçonnage, directement dans votre messagerie.",
};

/**
 * SITE VITRINE (public, /site). Charte de la console : bleu nuit, Red Hat (Display, Text, Mono), aucun dégradé.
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
  { I: IlluSimple, k: "Simple", t: "Trois minutes, par le SIREN", d: "Votre banque peut vous certifier dès l'ouverture du compte." },
  { I: IlluMail, k: "Dans le mail", t: "Le verdict avant de lire", d: "Rien à installer, rien à apprendre pour l'équipe." },
  { I: IlluAction, k: "Efficace", t: "Une action, pas un score", d: "Ce qu'il faut faire, et les trois raisons." },
  { I: IlluNetwork, k: "Ensemble", t: "Le vrai partenaire confirme", d: "Chaque fraude déjouée protège les autres." },
  { I: IlluShop, k: "Pour les TPE", t: "Un assistant simple", d: "L'essentiel d'abord, le reste replié." },
];
const STATS = FRAUD_STATS;
const SITUATIONS = [
  { title: "J'ai reçu un nouveau RIB", action: "Le vérifier", href: "#essai", urgent: false },
  { title: "On me demande un virement urgent", action: "Les bons réflexes", href: "/guide/fraude-au-president", urgent: false },
  { title: "J'ai déjà payé", action: "Que faire maintenant", href: "/guide/deja-paye", urgent: true },
];
const PLANS = [
  { name: "Vérifié", price: "Gratuit", text: "Pour être reconnu par vos clients et fournisseurs.", items: ["Page entreprise certifiée", "Badge « Entreprise vérifiée »", "Répondre aux demandes de confirmation", "Alerte si l'on se fait passer pour vous"] },
  { name: "Protection", price: "Abonnement mensuel", text: "Pour ne plus payer un fraudeur.", items: ["Analyse des mails, IBAN et virements", "Double vérification entre entreprises", "Surveillance des domaines sosies", "Assistant et formations de l'équipe"], featured: true },
  { name: "Partenaires", price: "Sur devis", text: "Banques, cabinets, assureurs.", items: ["Équiper vos clients par SIREN", "Attester identité et IBAN", "Vue d'ensemble, sans données sensibles", "API et marque blanche"] },
];

function Kicker({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return <p className={`text-sm font-semibold ${dark ? "text-brand-200" : "text-brand-700"}`}>{children}</p>;
}
function H2({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl ${className}`}>{children}</h2>;
}

export default function SitePage() {
  return (
    <div className="min-h-dvh bg-white pb-20 text-slate-700 sm:pb-0">
      <SiteHeader />

      {/* Héros : à l'abri sous le parapluie, même loin du bureau (les fraudeurs frappent pendant les absences). */}
      <section className="bg-white">
        <div className="relative isolate overflow-hidden bg-brand-900">
          {/* Mobile : la photo couvre tout, voilée. Écrans larges : la photo à droite, qui s'efface d'elle-même dans le bleu nuit (masque), sans démarcation. */}
          <Image
            src="/site/hero-parapluie.webp"
            alt="Un chef d'entreprise travaille sur son ordinateur, assis dans la mer sous un parapluie orange"
            fill
            priority
            sizes="(min-width: 1280px) 70vw, (min-width: 768px) 56vw, 100vw"
            className="-z-20 object-cover object-[50%_25%] md:left-auto! md:right-0 md:w-[60%]! md:object-[30%_22%] md:[mask-image:linear-gradient(to_right,transparent,black_40%)] xl:w-[72%]! xl:object-[50%_22%] xl:[mask-image:linear-gradient(to_right,transparent,black_35%)]"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-brand-900/75 md:hidden" />
          {/* Léger voile sous le texte, sans bord visible */}
          <div aria-hidden className="absolute inset-y-0 left-0 -z-10 hidden w-1/2 bg-gradient-to-r from-brand-900/60 to-transparent md:block" />
          <div className="mx-auto flex min-h-[440px] max-w-6xl items-center px-6 pb-10 pt-16 lg:min-h-[500px]">
            <div className="max-w-xl text-white">
              <Kicker dark>Le service de confiance des TPE et PME</Kicker>
              <h1 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-[54px]">Sachez à qui vous parlez et qui vous payez.</h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-brand-100">
                Faux RIB, faux dirigeant, faux fournisseur&nbsp;: Sentinelle vérifie avant que l&apos;argent ne parte, même quand vous n&apos;êtes pas là.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <HoverLink href="/signup" variant="light">Essayer gratuitement</HoverLink>
                <Link href="#essai" className="inline-flex h-12 items-center rounded-full border border-white/40 px-6 text-[15px] font-medium text-white transition-colors hover:bg-white/10">Vérifier un RIB</Link>
              </div>
            </div>
          </div>
          {/* La fraude en chiffres : sources officielles, cliquables */}
          <div className="border-t border-white/15 bg-brand-900/60 backdrop-blur-md">
            <dl className="mx-auto grid max-w-6xl gap-6 px-6 py-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-white/15">
              {STATS.map((x) => (
                <div key={x.value} className="sm:px-8 sm:first:pl-0">
                  <dt className="whitespace-nowrap text-4xl font-semibold tabular-nums tracking-tight text-white">{x.value}</dt>
                  <dd className="mt-1 text-sm text-brand-100">
                    {x.label}{" "}
                    <a href={x.href} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-xs text-brand-300 underline underline-offset-2 hover:text-white">{x.source}</a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Que vous arrive-t-il ? */}
        <div className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto grid max-w-6xl divide-y divide-slate-200 px-6 md:grid-cols-[auto_1fr_1fr_1fr] md:divide-x md:divide-y-0">
            <p className="flex items-center py-5 pr-8 text-base font-semibold text-brand-900">Que vous arrive-t-il&nbsp;?</p>
            {SITUATIONS.map((s) => (
              <Link key={s.title} href={s.href} className="group flex items-center justify-between gap-4 py-5 md:px-6">
                <span>
                  <span className={`block font-semibold ${s.urgent ? "text-red-700" : "text-slate-900"}`}>{s.title}</span>
                  <span className="text-sm text-slate-500">{s.action}</span>
                </span>
                <ArrowRight className={`h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1 ${s.urgent ? "text-red-600" : "text-brand-700"}`} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Sources et outils */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl space-y-5 px-6 py-7">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-500">
            <span className="font-semibold text-slate-900">Vérifié à la source</span>
            {SOURCES.map((s) => (
              <span key={s} className="flex items-center gap-3"><span aria-hidden className="h-1 w-1 rounded-full bg-slate-300" />{s}</span>
            ))}
            <span className="flex items-center gap-3">
              <span aria-hidden className="h-1 w-1 rounded-full bg-slate-300" />
              <span className="inline-flex items-center gap-1.5 rounded bg-[#000091] py-0.5 pl-1 pr-2 text-xs font-semibold text-white">
                <Image src="/logos/proconnect-logo.png" alt="" width={20} height={17} className="h-4 w-auto" /> ProConnect
              </span>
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

      {/* Dans la boîte de réception */}
      <section id="preuves" className="relative scroll-mt-20 overflow-hidden border-y border-brand-100 bg-brand-50">
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <Kicker>Dans votre boîte de réception</Kicker>
            <H2>Chaque mail porte son verdict</H2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-600">
              Votre équipe sait où regarder, sans changer ses habitudes.
            </p>
          </Reveal>
          <Reveal delay={150}><LiveInbox /></Reveal>
        </div>
        <div className="relative mx-auto max-w-6xl px-6 pb-16">
          <ul className="grid gap-8 border-t border-slate-200 pt-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-0 lg:divide-x lg:divide-slate-200">
            {PROOFS.map((p, i) => (
              <li key={p.t} className="lg:px-6 lg:first:pl-0 lg:last:pr-0">
                <Reveal delay={i * 80}>
                  <p.I />
                  <p className="mt-3 text-sm font-semibold text-brand-700">{p.k}</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{p.t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{p.d}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Ordinateur + téléphone */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <Kicker>Sur l&apos;ordinateur et le téléphone</Kicker>
          <H2>Décider en un geste, valider sur son téléphone</H2>
          <p className="mt-4 text-lg leading-relaxed text-slate-600">
            Chaque action sensible se confirme par un code sur le téléphone.
          </p>
        </Reveal>
        <Reveal delay={150}><Devices /></Reveal>
      </section>

      {/* Essai en direct */}
      <section id="essai" className="scroll-mt-20 border-y border-brand-100 bg-brand-50">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <Reveal className="mx-auto max-w-2xl text-center">
            <Kicker>Essayez maintenant</Kicker>
            <H2>Un doute ? Vérifiez-le ici</H2>
            <p className="mx-auto mt-4 text-lg text-slate-600">La vraie vérification de Sentinelle, sans compte.</p>
          </Reveal>
          <div className="mt-8"><TryIt /></div>
        </div>
      </section>

      {/* Comment ça marche */}
      <section id="fonctionnement" className="scroll-mt-20 bg-brand-900 text-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal className="mx-auto max-w-3xl text-center">
            <Kicker dark>Comment ça marche</Kicker>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Du mail reçu au bon réflexe</h2>
          </Reveal>
          <div className="mt-12"><HowItWorks dark /></div>
        </div>
      </section>

      {/* Le réseau */}
      <section id="reseau" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <Reveal className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-end">
            <div>
              <Kicker>Le réseau</Kicker>
              <H2>« Ce n&apos;est pas nous. »</H2>
            </div>
            <p className="text-lg leading-relaxed text-slate-600">
              Le vrai fournisseur dément, tous ses clients sont protégés.
            </p>
          </Reveal>
          <div className="mt-10"><NetworkAnimation /></div>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200 pt-6 text-[15px]">
            <span className="text-sm text-slate-500">Diffusé par ceux qui connaissent déjà votre entreprise</span>
            <span className="flex items-center gap-2 font-medium text-slate-900"><Landmark className="h-4 w-4 text-brand-700" /> Banques</span>
            <span className="flex items-center gap-2 font-medium text-slate-900"><Calculator className="h-4 w-4 text-brand-700" /> Experts-comptables</span>
            <span className="flex items-center gap-2 font-medium text-slate-900"><Shield className="h-4 w-4 text-brand-700" /> Assureurs</span>
          </div>
        </div>
      </section>

      {/* Tarifs */}
      <section id="tarifs" className="relative scroll-mt-20 overflow-hidden border-y border-brand-100 bg-brand-50">
        <div className="relative mx-auto max-w-6xl px-6 py-16">
          <Reveal>
            <Kicker>Tarifs</Kicker>
            <H2>Gratuit pour être reconnu, payant pour être protégé</H2>
          </Reveal>
          <div className="mt-12 grid items-stretch gap-4 lg:grid-cols-3">
            {PLANS.map((p, i) => (
              <Reveal key={p.name} delay={i * 100}>
                <div className={`relative flex h-full flex-col overflow-hidden rounded-xl p-7 ${p.featured ? "bg-brand-900 text-white lg:-my-3 lg:py-10" : "border border-slate-200 bg-white"}`}>
                  <div className="relative flex h-full flex-col">
                    {p.featured && <span className="absolute right-0 top-0 rounded bg-white/15 px-2 py-0.5 text-xs font-medium text-white">Recommandé</span>}
                    <p className={`text-sm font-semibold ${p.featured ? "text-brand-200" : "text-brand-700"}`}>{p.name}</p>
                    <p className={`mt-2 text-2xl font-semibold ${p.featured ? "text-white" : "text-slate-900"}`}>{p.price}</p>
                    <p className={`mt-1 text-sm ${p.featured ? "text-brand-100" : "text-slate-500"}`}>{p.text}</p>
                    <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                      {p.items.map((it) => <li key={it} className="flex gap-2"><Check className={`mt-0.5 h-4 w-4 shrink-0 ${p.featured ? "text-emerald-300" : "text-emerald-600"}`} /> {it}</li>)}
                    </ul>
                    <HoverLink href="/signup" variant={p.featured ? "light" : "dark"} size="sm" className="mt-7 w-full">
                      {p.name === "Partenaires" ? "Nous contacter" : "Commencer"}
                    </HoverLink>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Vibe Coding Arena II */}
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <div className="absolute inset-0 opacity-60"><Aurora colorStops={["#1a56cf", "#5a8ae9", "#0d2556"]} amplitude={0.7} blend={0.5} /></div>
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-8 px-6 py-14 sm:flex-row">
          <Image src="/site/vca-ii.webp" alt="Vibe Coding Arena II" width={1406} height={944} className="h-28 w-auto" />
          <div>
            <Kicker dark>Projet présenté lors de la Vibe Coding Arena II</Kicker>
            <p className="mt-1 text-2xl font-semibold">Porté par le groupe BRUTECH</p>
            <p className="mt-2 max-w-xl text-brand-100">Conçu et livré en 32 heures.</p>
          </div>
          {DEMO_HREF && <HoverLink href={DEMO_HREF} variant="light" className="shrink-0 sm:ml-auto">Voir la démo</HoverLink>}
        </div>
      </section>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-6 py-8 text-sm text-slate-500">
          <Logo className="[&_img]:h-6 [&_span]:text-base" />
          <Link href="/guide" className="hover:text-slate-900">Que faire si… ?</Link>
          <Link href="/newsletter" className="hover:text-slate-900">Le mois de la fraude</Link>
          <Link href="/login" className="hover:text-slate-900">Se connecter</Link>
          <span>Groupe BRUTECH</span>
          <MadeInFrance className="ml-auto" />
        </div>
      </footer>
    </div>
  );
}
