import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, Calculator, Check, ChevronDown, Landmark, Mail, Shield, Target, Users, Zap, Store } from "lucide-react";
import { Logo } from "@/components/logo";
import { BrandLogo, type BrandName } from "@/components/brand-logo";
import { MadeInFrance } from "@/components/made-in-france";
import { Reveal } from "@/components/site/reveal";
import { MailVerdictDemo } from "@/components/site/mail-verdict-demo";
import { HowItWorks } from "@/components/site/how-it-works";

export const metadata: Metadata = {
  title: "Sentinelle : sachez à qui vous parlez et qui vous payez",
  description: "Le registre de confiance des entreprises, et la protection contre les faux RIB, la fraude au président et l'hameçonnage, directement dans votre messagerie.",
};

/**
 * SITE VITRINE (public, /site). Même charte que la console : bleu nuit, Figtree, sobre, sans dégradé.
 * Logos : sources de données publiques en TEXTE (pas de logo d'État) ; outils compatibles en usage
 * nominatif (« se branche sur ») ; aucun « partenaire » affiché sans accord signé.
 */
const PROOFS = [
  { icon: Zap, title: "Simple", text: "Trois minutes, par le SIREN. Votre banque peut vous certifier dès l'ouverture du compte." },
  { icon: Mail, title: "Dans le mail", text: "Le verdict s'affiche dans votre messagerie. Rien à installer, rien à apprendre." },
  { icon: Target, title: "Efficace", text: "Pas de score à interpréter : ce qu'il faut faire, et les trois raisons." },
  { icon: Users, title: "Ensemble", text: "Le vrai partenaire confirme ou dément. Chaque fraude déjouée protège les autres." },
  { icon: Store, title: "Pour les TPE", text: "Moins de dix personnes ? L'essentiel d'abord, un assistant qui répond simplement." },
];
const SOURCES = ["Base Sirene (INSEE)", "Registre national des entreprises", "VIES (TVA européenne)", "Base Adresse Nationale", "BODACC"];
const TOOLS: BrandName[] = ["google-gmail", "microsoft-icon", "pennylane", "cegid", "ebp", "sage", "payfit", "lucca", "hubspot", "sellsy"];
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

export default function SitePage() {
  return (
    <div className="min-h-dvh bg-white text-slate-700">
      {/* En-tête */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
          <Link href="/site" aria-label="Sentinelle, accueil"><Logo className="[&_img]:h-8 [&_span]:text-xl" /></Link>
          <nav className="hidden flex-1 gap-6 text-sm text-slate-600 md:flex">
            <a href="#preuves" className="hover:text-slate-900">Produit</a>
            <a href="#fonctionnement" className="hover:text-slate-900">Comment ça marche</a>
            <a href="#reseau" className="hover:text-slate-900">Réseau</a>
            <a href="#tarifs" className="hover:text-slate-900">Tarifs</a>
            <Link href="/guide" className="hover:text-slate-900">Guide</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="hidden h-10 items-center rounded-md px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex">Se connecter</Link>
            <Link href="/signup" className="inline-flex h-10 items-center rounded-md bg-brand-700 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-800">Essayer gratuitement</Link>
          </div>
        </div>
      </header>

      {/* Héros */}
      <section className="mx-auto grid max-w-6xl items-center gap-16 px-6 pb-24 pt-16 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
        <div>
          <Reveal>
            <p className="text-sm font-semibold text-brand-700">Anti-fraude pour les TPE et PME</p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">Sachez à qui vous parlez et qui vous payez.</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Sentinelle repère les faux RIB, la fraude au président et l&apos;hameçonnage directement dans votre messagerie, et fait confirmer par le vrai partenaire avant que l&apos;argent ne parte.
            </p>
          </Reveal>
          <Reveal delay={150} className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="inline-flex h-11 items-center gap-2 rounded-md bg-brand-700 px-5 text-[15px] font-medium text-white transition-colors hover:bg-brand-800">
              Essayer gratuitement <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/visite" className="inline-flex h-11 items-center rounded-md border border-slate-300 px-5 text-[15px] font-medium text-slate-900 transition-colors hover:bg-slate-50">Voir la visite guidée</Link>
          </Reveal>
          <Reveal delay={250} className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" /> Inscription en 3 minutes</span>
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" /> Alerte, ne bloque jamais</span>
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" /> Lecture seule de la messagerie</span>
          </Reveal>
        </div>
        <Reveal delay={200} className="pb-10">
          <MailVerdictDemo />
        </Reveal>
      </section>

      {/* Sources officielles et outils */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-slate-900">Vérifié à la source</p>
            <p className="mt-1 text-sm text-slate-500">Chaque entreprise est contrôlée auprès des registres publics.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {SOURCES.map((s) => <li key={s} className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700">{s}</li>)}
              <li className="flex items-center rounded-md bg-[#000091] px-3 py-1.5" title="Connexion avec ProConnect">
                <Image src="/logos/proconnect-logo.png" alt="ProConnect" width={96} height={24} className="h-5 w-auto" />
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Se branche sur vos outils</p>
            <p className="mt-1 text-sm text-slate-500">Messagerie, comptabilité, paie, CRM : en lecture seule.</p>
            <ul className="mt-4 flex flex-wrap items-center gap-4">
              {TOOLS.map((t) => <li key={t} className="opacity-90 grayscale-[30%] transition hover:grayscale-0"><BrandLogo name={t} className="h-8 w-8" /></li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* Les cinq preuves */}
      <section id="preuves" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-24">
        <Reveal>
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-slate-900">Une protection que l&apos;équipe n&apos;a pas besoin d&apos;apprendre</h2>
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PROOFS.map((p, i) => (
            <Reveal key={p.title} delay={i * 90}>
              <div className="h-full rounded-xl border border-slate-200 p-5 transition-colors hover:border-brand-300 hover:bg-brand-50/40">
                <p.icon className="h-5 w-5 text-brand-700" />
                <p className="mt-4 font-semibold text-slate-900">{p.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Comment ça marche */}
      <section id="fonctionnement" className="scroll-mt-20 border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <Reveal>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Les outils observent, les règles jugent, l&apos;agent explique</h2>
            <p className="mt-3 max-w-2xl text-slate-600">Le score est calculé par des règles fixes : identique d&apos;une fois sur l&apos;autre, et toujours explicable.</p>
          </Reveal>
          <div className="mt-12"><HowItWorks /></div>
        </div>
      </section>

      {/* Le réseau */}
      <section id="reseau" className="mx-auto grid max-w-6xl scroll-mt-20 gap-12 px-6 py-24 lg:grid-cols-2">
        <Reveal>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">« Ce n&apos;est pas nous. »</h2>
          <p className="mt-4 text-lg leading-relaxed text-slate-600">
            Un doute sur un nouvel IBAN ? Sentinelle pose la question au vrai fournisseur, sur sa page certifiée, jamais à l&apos;expéditeur du mail. S&apos;il dément, la fraude est confirmée, l&apos;IBAN entre dans la base de menaces et ses autres clients sont protégés avant même de recevoir le mail.
          </p>
        </Reveal>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Landmark, t: "Les banques", d: "Certifient l'entreprise dès l'ouverture du compte pro." },
            { icon: Calculator, t: "Les experts-comptables", d: "Équipent leurs clients et les relient entre eux." },
            { icon: Shield, t: "Les assureurs", d: "Financent la protection pour réduire les sinistres." },
          ].map((c, i) => (
            <Reveal key={c.t} delay={i * 100}>
              <div className="h-full rounded-xl border border-slate-200 p-5">
                <c.icon className="h-5 w-5 text-brand-700" />
                <p className="mt-4 font-semibold text-slate-900">{c.t}</p>
                <p className="mt-1.5 text-sm text-slate-600">{c.d}</p>
              </div>
            </Reveal>
          ))}
          <p className="text-sm text-slate-500 sm:col-span-3">Partenaires de distribution en cours de discussion : leurs logos apparaîtront ici une fois les accords signés.</p>
        </div>
      </section>

      {/* Tarifs */}
      <section id="tarifs" className="scroll-mt-20 border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <Reveal><h2 className="text-3xl font-semibold tracking-tight text-slate-900">Gratuit pour être reconnu, payant pour être protégé</h2></Reveal>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {PLANS.map((p, i) => (
              <Reveal key={p.name} delay={i * 100}>
                <div className={`flex h-full flex-col rounded-xl bg-white p-6 ${p.featured ? "border-2 border-brand-600" : "border border-slate-200"}`}>
                  <p className="text-sm font-semibold text-brand-700">{p.name}</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{p.price}</p>
                  <p className="mt-1 text-sm text-slate-500">{p.text}</p>
                  <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                    {p.items.map((it) => <li key={it} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {it}</li>)}
                  </ul>
                  <Link href="/signup" className={`mt-6 inline-flex h-10 items-center justify-center rounded-md text-sm font-medium transition-colors ${p.featured ? "bg-brand-700 text-white hover:bg-brand-800" : "border border-slate-300 text-slate-900 hover:bg-slate-50"}`}>
                    {p.name === "Partenaires" ? "Nous contacter" : "Commencer"}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-6 py-24">
        <Reveal><h2 className="text-3xl font-semibold tracking-tight text-slate-900">Questions fréquentes</h2></Reveal>
        <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-slate-900">
                {f.q} <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Vibe Coding Arena II */}
      <section className="border-t border-slate-200 bg-brand-900 text-white">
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

      {/* Pied de page */}
      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-6 py-8 text-sm text-slate-500">
          <Logo className="[&_img]:h-6 [&_span]:text-base" />
          <Link href="/guide" className="hover:text-slate-900">Que faire si… ?</Link>
          <Link href="/newsletter" className="hover:text-slate-900">Le mois de la fraude</Link>
          <Link href="/login" className="hover:text-slate-900">Se connecter</Link>
          <span className="flex items-center gap-1.5"><Building2 className="h-4 w-4" /> Groupe BRUTECH</span>
          <MadeInFrance className="ml-auto" />
        </div>
      </footer>
    </div>
  );
}
