import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calculator, Check, ChevronDown, Landmark, Shield } from "lucide-react";
import { Logo } from "@/components/logo";
import { BrandLogo, type BrandName } from "@/components/brand-logo";
import { MadeInFrance } from "@/components/made-in-france";
import { Reveal } from "@/components/site/reveal";
import { MailVerdictDemo } from "@/components/site/mail-verdict-demo";
import { HowItWorks } from "@/components/site/how-it-works";
import { ProductGallery } from "@/components/site/product-gallery";
import { NetworkAnimation } from "@/components/site/network-animation";
import { SiteHeader } from "@/components/site/site-header";
import { Crop } from "@/components/site/crop";

export const metadata: Metadata = {
  title: "Sentinelle : sachez à qui vous parlez et qui vous payez",
  description: "Le registre de confiance des entreprises, et la protection contre les faux RIB, la fraude au président et l'hameçonnage, directement dans votre messagerie.",
};

/**
 * SITE VITRINE (public, /site). Même charte que la console : bleu nuit, Figtree, sobre, sans dégradé.
 * Montre le VRAI produit (captures de l'app) plutôt que des icônes génériques.
 * Logos : sources publiques en texte ; outils compatibles en usage nominatif ; aucun « partenaire » sans accord.
 */
const C = (name: string) => `/visite/captures/${name}.jpg`;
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
const FAQ = [
  { q: "Sentinelle bloque-t-il mes mails ou mes virements ?", a: "Non. Sentinelle alerte, il ne bloque jamais : une explication claire et l'action à faire, la décision vous appartient." },
  { q: "Que deviennent mes données ?", a: "Lecture seule de la messagerie ; chaque entreprise ne voit que ses propres données. Les partenaires (cabinet, banque) ne voient que des indicateurs, jamais vos mails ni vos montants." },
  { q: "Faut-il que mes fournisseurs soient inscrits ?", a: "Non, Sentinelle vous protège dès le premier jour. Quand un fournisseur rejoint le réseau, il peut en plus confirmer lui-même ses changements de RIB." },
  { q: "L'intelligence artificielle décide-t-elle à ma place ?", a: "Non. Les outils observent, des règles fixes jugent, l'agent explique en français. Il ne peut ni baisser une alerte ni décider seul." },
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
      <section className="mx-auto max-w-6xl px-6 py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <Kicker>Le produit</Kicker>
          <H2>Là où votre équipe travaille déjà</H2>
          <p className="mt-4 text-lg text-slate-600">Pas une appli de plus à surveiller : Sentinelle s&apos;affiche dans la messagerie, et la console ne sert qu&apos;à décider.</p>
        </Reveal>
        <Reveal delay={150} className="mt-10"><ProductGallery /></Reveal>
      </section>

      {/* Les preuves, en vraies captures */}
      <section id="preuves" className="scroll-mt-20 border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <Reveal>
            <Kicker>Pourquoi ça marche</Kicker>
            <H2 className="max-w-2xl">Une protection que l&apos;équipe n&apos;a pas besoin d&apos;apprendre</H2>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-6">
            <Reveal className="md:col-span-4">
              <article className="h-full rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm font-semibold text-brand-700">Dans le mail</p>
                <h3 className="mt-1 text-xl font-semibold text-slate-900">Le verdict, avant même de lire</h3>
                <p className="mt-1.5 text-slate-600">Un bandeau en tête du message, les raisons à côté. Rien à installer, rien à apprendre.</p>
                <Crop src={C("mail-faux-rib")} box={{ x: 404, y: 160, w: 1170, h: 330 }} alt="Bandeau de fraude et verdict dans la messagerie" className="mt-5" />
              </article>
            </Reveal>
            <Reveal delay={100} className="md:col-span-2">
              <article className="h-full rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm font-semibold text-brand-700">Simple</p>
                <h3 className="mt-1 text-xl font-semibold text-slate-900">Trois minutes, par le SIREN</h3>
                <p className="mt-1.5 text-slate-600">Votre banque peut même vous certifier à l&apos;ouverture du compte.</p>
                <Crop src={C("signup-siren")} box={{ x: 157, y: 504, w: 448, h: 199 }} alt="Entreprise retrouvée au registre" className="mt-5" />
              </article>
            </Reveal>
            <Reveal className="md:col-span-2">
              <article className="h-full rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm font-semibold text-brand-700">Efficace</p>
                <h3 className="mt-1 text-xl font-semibold text-slate-900">Ce qu&apos;il faut faire, pas un score</h3>
                <Crop src={C("alerte")} box={{ x: 770, y: 137, w: 704, h: 300 }} alt="Verdict en mots et trois raisons" className="mt-5" />
              </article>
            </Reveal>
            <Reveal delay={100} className="md:col-span-2">
              <article className="h-full rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm font-semibold text-brand-700">Ensemble</p>
                <h3 className="mt-1 text-xl font-semibold text-slate-900">On se protège les uns les autres</h3>
                <Crop src={C("trr-reseau")} box={{ x: 1057, y: 492, w: 409, h: 170 }} alt="Alerte d'usurpation chez le partenaire" className="mt-5" />
              </article>
            </Reveal>
            <Reveal delay={200} className="md:col-span-2">
              <article className="h-full rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm font-semibold text-brand-700">Pour les TPE</p>
                <h3 className="mt-1 text-xl font-semibold text-slate-900">Un assistant qui répond simplement</h3>
                <Crop src={C("assistant")} box={{ x: 1176, y: 300, w: 400, h: 400 }} alt="L'assistant Sentinelle" className="mt-5" />
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Comment ça marche */}
      <section id="fonctionnement" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-24">
        <Reveal>
          <Kicker>Comment ça marche</Kicker>
          <H2>Les outils observent, les règles jugent, l&apos;agent explique</H2>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">Le score est calculé par des règles fixes : identique d&apos;une fois sur l&apos;autre, et toujours explicable.</p>
        </Reveal>
        <div className="mt-14"><HowItWorks /></div>
      </section>

      {/* Le réseau */}
      <section id="reseau" className="scroll-mt-20 border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 lg:grid-cols-2">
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
      <section id="tarifs" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-24">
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
      </section>

      {/* FAQ */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <Reveal>
            <Kicker>Questions fréquentes</Kicker>
            <H2>Ce qu&apos;on nous demande</H2>
          </Reveal>
          <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium text-slate-900">
                  {f.q} <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-slate-600">{f.a}</p>
              </details>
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
