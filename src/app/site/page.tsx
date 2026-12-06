import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calculator, Check, Landmark, Shield } from "lucide-react";
import { Logo } from "@/components/logo";
import { BrandLogo, type BrandName } from "@/components/brand-logo";
import { MadeInFrance } from "@/components/made-in-france";
import { Reveal } from "@/components/site/reveal";
import { MailVerdictDemo } from "@/components/site/mail-verdict-demo";
import { HowItWorks } from "@/components/site/how-it-works";
import { ProductGallery } from "@/components/site/product-gallery";
import { NetworkAnimation } from "@/components/site/network-animation";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Sentinelle : sachez à qui vous parlez et qui vous payez",
  description: "Le registre de confiance des entreprises, et la protection contre les faux RIB, la fraude au président et l'hameçonnage, directement dans votre messagerie.",
};

/**
 * SITE VITRINE (public, /site). Même charte que la console : bleu nuit, Figtree, sobre, sans dégradé.
 * Montre le VRAI produit (captures de l'app) plutôt que des icônes génériques.
 * Logos : sources publiques en texte ; outils compatibles en usage nominatif ; aucun « partenaire » sans accord.
 */
const SOURCES = ["Sirene (INSEE)", "Registre national des entreprises", "VIES", "Base Adresse Nationale", "BODACC"];
const TOOLS: { name: BrandName; label: string }[] = [
  { name: "google-gmail", label: "Gmail" }, { name: "microsoft-icon", label: "Microsoft 365" }, { name: "pennylane", label: "Pennylane" },
  { name: "cegid", label: "Cegid" }, { name: "ebp", label: "EBP" }, { name: "sage", label: "Sage" }, { name: "payfit", label: "PayFit" },
  { name: "lucca", label: "Lucca" }, { name: "sellsy", label: "Sellsy" }, { name: "axonaut", label: "Axonaut" },
];
const PLANS = [
  { name: "Vérifié", price: "Gratuit", text: "Pour être reconnu par vos clients et fournisseurs.", items: ["Page entreprise certifiée", "Badge « Entreprise vérifiée »", "Répondre aux demandes de confirmation", "Alerte si l'on se fait passer pour vous"] },
  { name: "Protection", price: "Abonnement mensuel", text: "Pour ne plus payer un fraudeur.", items: ["Analyse des mails, IBAN et virements", "Double vérification entre entreprises", "Surveillance des domaines sosies", "Assistant et formations de l'équipe"], featured: true },
  { name: "Partenaires", price: "Sur devis", text: "Banques, cabinets, assureurs.", items: ["Équiper vos clients par SIREN", "Attester identité et IBAN", "Vue d'ensemble, sans données sensibles", "API et marque blanche"] },
];
const PROOFS = [
  { k: "Simple", t: "Trois minutes, par le SIREN", d: "Votre banque peut vous certifier dès l'ouverture du compte." },
  { k: "Dans le mail", t: "Le verdict avant de lire", d: "Rien à installer, rien à apprendre pour l'équipe." },
  { k: "Efficace", t: "Une action, pas un score", d: "Ce qu'il faut faire, et les trois raisons." },
  { k: "Ensemble", t: "Le vrai partenaire confirme", d: "Chaque fraude déjouée protège les autres." },
  { k: "Pour les TPE", t: "Un assistant simple", d: "L'essentiel d'abord, le reste replié." },
];

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-semibold text-brand-700">{children}</p>;
}
function H2({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl ${className}`}>{children}</h2>;
}

export default function SitePage() {
  return (
    <div className="min-h-dvh bg-white pb-20 text-slate-700 sm:pb-0">
      <SiteHeader />

      {/* Héros */}
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-14 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
        <div>
          <Reveal>
            <Kicker>Anti-fraude pour les TPE et PME</Kicker>
            <h1 className="mt-3 text-[44px] font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl">
              Sachez à qui vous parlez <span className="text-brand-700">et qui vous payez.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              Sentinelle repère les faux RIB, la fraude au président et l&apos;hameçonnage directement dans votre messagerie, et fait confirmer par le vrai partenaire avant que l&apos;argent ne parte.
            </p>
          </Reveal>
          <Reveal delay={150} className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="inline-flex h-12 items-center gap-2 rounded-md bg-brand-700 px-6 text-[15px] font-medium text-white transition-colors hover:bg-brand-800">
              Essayer gratuitement <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/visite" className="inline-flex h-12 items-center rounded-md border border-slate-300 px-6 text-[15px] font-medium text-slate-900 transition-colors hover:bg-slate-50">Voir la visite guidée</Link>
          </Reveal>
          <Reveal delay={250} className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" /> Inscription en 3 minutes</span>
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" /> Alerte, ne bloque jamais</span>
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" /> Lecture seule</span>
          </Reveal>
        </div>
        <Reveal delay={200}>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 pb-6 pt-10 sm:px-10">
            <MailVerdictDemo />
          </div>
        </Reveal>
      </section>

      {/* Sources et outils : une ligne chacun */}
      <section className="border-y border-slate-200 bg-slate-50">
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
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-500">
            <span className="mr-2 font-semibold text-slate-900">Se branche sur vos outils</span>
            {TOOLS.map((t) => (
              <span key={t.name} title={t.label} className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white grayscale transition hover:grayscale-0">
                <BrandLogo name={t.name} className="h-5 w-5" />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Le vrai produit */}
      <section id="preuves" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <Kicker>Le produit</Kicker>
          <H2>Là où votre équipe travaille déjà</H2>
          <p className="mt-4 text-lg text-slate-600">Pas une appli de plus à surveiller : Sentinelle s&apos;affiche dans la messagerie, et la console ne sert qu&apos;à décider.</p>
        </Reveal>
        <Reveal delay={150} className="mt-10"><ProductGallery /></Reveal>
        <Reveal delay={200}>
          <ul className="mt-14 grid gap-8 border-t border-slate-200 pt-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-0 lg:divide-x lg:divide-slate-200">
            {PROOFS.map((p) => (
              <li key={p.t} className="lg:px-6 lg:first:pl-0 lg:last:pr-0">
                <p className="text-sm font-semibold text-brand-700">{p.k}</p>
                <p className="mt-1 font-semibold text-slate-900">{p.t}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{p.d}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* Comment ça marche */}
      <section id="fonctionnement" className="scroll-mt-20 border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-6 py-16">
        <Reveal>
          <Kicker>Comment ça marche</Kicker>
          <H2>Les outils observent, les règles jugent, l&apos;agent explique</H2>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">Le score est calculé par des règles fixes : identique d&apos;une fois sur l&apos;autre, et toujours explicable.</p>
        </Reveal>
        <div className="mt-14"><HowItWorks /></div>
        </div>
      </section>

      {/* Le réseau */}
      <section id="reseau" className="scroll-mt-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-2">
          <Reveal>
            <Kicker>Le réseau</Kicker>
            <H2>« Ce n&apos;est pas nous. »</H2>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              Un doute sur un nouvel IBAN ? Sentinelle pose la question au vrai fournisseur, sur sa page certifiée, jamais à l&apos;expéditeur du mail. S&apos;il dément, ses autres clients sont protégés avant même de recevoir le faux mail.
            </p>
            <div className="mt-8 border-t border-slate-200 pt-6">
              <p className="text-sm text-slate-500">Diffusé par ceux qui connaissent déjà votre entreprise</p>
              <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-medium text-slate-900">
                <li className="flex items-center gap-2"><Landmark className="h-4 w-4 text-brand-700" /> Banques</li>
                <li className="flex items-center gap-2"><Calculator className="h-4 w-4 text-brand-700" /> Experts-comptables</li>
                <li className="flex items-center gap-2"><Shield className="h-4 w-4 text-brand-700" /> Assureurs</li>
              </ul>
            </div>
          </Reveal>
          <Reveal delay={150}><NetworkAnimation /></Reveal>
        </div>
      </section>

      {/* Tarifs */}
      <section id="tarifs" className="scroll-mt-20 border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-6 py-16">
        <Reveal>
          <Kicker>Tarifs</Kicker>
          <H2>Gratuit pour être reconnu, payant pour être protégé</H2>
        </Reveal>
        <div className="mt-12 grid items-stretch gap-4 lg:grid-cols-3">
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 100}>
              <div className={`relative flex h-full flex-col rounded-xl p-7 ${p.featured ? "bg-brand-900 text-white lg:-my-3 lg:py-10" : "border border-slate-200 bg-white"}`}>
                {p.featured && <span className="absolute right-5 top-5 rounded bg-white/15 px-2 py-0.5 text-xs font-medium text-white">Recommandé</span>}
                <p className={`text-sm font-semibold ${p.featured ? "text-brand-200" : "text-brand-700"}`}>{p.name}</p>
                <p className={`mt-2 text-2xl font-semibold ${p.featured ? "text-white" : "text-slate-900"}`}>{p.price}</p>
                <p className={`mt-1 text-sm ${p.featured ? "text-brand-100" : "text-slate-500"}`}>{p.text}</p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {p.items.map((it) => <li key={it} className="flex gap-2"><Check className={`mt-0.5 h-4 w-4 shrink-0 ${p.featured ? "text-emerald-300" : "text-emerald-600"}`} /> {it}</li>)}
                </ul>
                <Link href="/signup" className={`mt-7 inline-flex h-11 items-center justify-center rounded-md text-sm font-medium transition-colors ${p.featured ? "bg-white text-brand-900 hover:bg-brand-50" : "border border-slate-300 text-slate-900 hover:bg-slate-50"}`}>
                  {p.name === "Partenaires" ? "Nous contacter" : "Commencer"}
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
        </div>
      </section>

      {/* Vibe Coding Arena II */}
      <section className="bg-brand-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-6 py-14 sm:flex-row">
          <Image src="/site/vca-ii.webp" alt="Vibe Coding Arena II" width={1406} height={944} className="h-28 w-auto" />
          <div>
            <p className="text-sm font-semibold text-brand-200">Projet présenté lors de la Vibe Coding Arena II</p>
            <p className="mt-1 text-2xl font-semibold">Porté par le groupe BRUTECH</p>
            <p className="mt-2 max-w-xl text-brand-100">Conçu et livré en 32 heures : un produit utilisable, sécurisé et documenté pour protéger les TPE et PME de la fraude.</p>
          </div>
          <Link href="/visite" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-md bg-white px-5 text-[15px] font-medium text-brand-900 transition-colors hover:bg-brand-50 sm:ml-auto">
            Voir la démo <ArrowRight className="h-4 w-4" />
          </Link>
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
