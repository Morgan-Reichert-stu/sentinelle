import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calculator, Check, Landmark, Shield } from "lucide-react";
import { Logo } from "@/components/logo";
import { BrandLogo, type BrandName } from "@/components/brand-logo";
import { MadeInFrance } from "@/components/made-in-france";
import { Reveal } from "@/components/site/reveal";
import { HowItWorks } from "@/components/site/how-it-works";
import { NetworkAnimation } from "@/components/site/network-animation";
import { SiteHeader } from "@/components/site/site-header";
import { Marquee } from "@/components/ui/marquee";
import Aurora from "@/components/Aurora";
import { HoverLink } from "@/components/site/hover-link";
import { TryIt } from "@/components/site/try-it";
import { LiveInbox } from "@/components/site/live-inbox";
import { Devices } from "@/components/site/devices";
import { IlluAction, IlluMail, IlluNetwork, IlluShop, IlluSimple } from "@/components/site/illustrations";

export const metadata: Metadata = {
  title: "Sentinelle : sachez à qui vous parlez et qui vous payez",
  description: "Le registre de confiance des entreprises, et la protection contre les faux RIB, la fraude au président et l'hameçonnage, directement dans votre messagerie.",
};

/**
 * SITE VITRINE (public, /site). Charte de la console : bleu nuit, Figtree, aucun dégradé.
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

      {/* Héros « service public » : on clique sur ce qui nous arrive. Photo d'une vraie petite entreprise. */}
      <section className="border-t-4 border-brand-900 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-14 lg:grid-cols-[1.15fr_1fr] lg:py-20">
          <div>
            <Kicker>Le service de confiance des TPE et PME</Kicker>
            <h1 className="mt-3 text-[40px] font-semibold leading-[1.08] tracking-tight text-brand-900 sm:text-[56px]">
              Sachez à qui vous parlez et qui vous payez.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">Fleuriste, garage, boulangerie, cabinet : que vous arrive-t-il&nbsp;?</p>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              {SITUATIONS.map((s) => (
                <Link
                  key={s.title}
                  href={s.href}
                  className={`group rounded-lg border p-4 transition-colors ${s.urgent ? "border-red-300 bg-red-50/60 hover:border-red-500" : "border-slate-300 hover:border-brand-600 hover:bg-brand-50/50"}`}
                >
                  <p className={`font-semibold leading-snug ${s.urgent ? "text-red-800" : "text-brand-900"}`}>{s.title}</p>
                  <p className={`mt-1 flex items-center gap-1 text-sm ${s.urgent ? "text-red-700" : "text-slate-500"}`}>
                    {s.action} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </p>
                </Link>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              <span className="flex items-center gap-1.5"><Landmark className="h-4 w-4 text-brand-700" /> Données publiques de l&apos;État</span>
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" /> Alerte, ne bloque jamais</span>
              <MadeInFrance />
            </div>
          </div>
          <figure className="relative">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl sm:aspect-[4/3] lg:aspect-[4/5]">
              <Image src="/site/hero-fleuriste.jpg" alt="Une fleuriste dans sa boutique" fill priority sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
            </div>
            <div className="absolute -left-4 bottom-8 max-w-[260px] rounded-lg border border-slate-200 bg-white p-4 shadow-xl sm:-left-8">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> Fournisseur vérifié</p>
              <p className="mt-0.5 text-sm text-slate-700">Le nouveau RIB du grossiste a été confirmé par sa banque.</p>
            </div>
            <figcaption className="mt-2 text-right text-xs text-slate-400">Photo : Ellicia, Unsplash</figcaption>
          </figure>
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
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Les outils observent, les règles jugent, l&apos;agent explique</h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-brand-100">Un score fixe, toujours explicable.</p>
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
          <HoverLink href="/visite" variant="light" className="shrink-0 sm:ml-auto">Voir la démo</HoverLink>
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
