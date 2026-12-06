import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Braces, ChevronDown, Gauge, Plug, SlidersHorizontal, Upload, Users } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { getSimpleMode } from "@/core/simple-mode";

export const metadata: Metadata = { title: "Réglages" };

type Section = { href: string; icon: typeof Plug; title: string; text: string };

// Ce qui compte pour une TPE : brancher ses outils, choisir sa vigilance, son équipe
const ESSENTIALS: Section[] = [
  { href: "/connectors", icon: Plug, title: "Connecter mes outils", text: "Votre messagerie, votre banque et le logiciel de votre comptable : Sentinelle veille ensuite tout seul." },
  { href: "/rules", icon: Gauge, title: "Niveau de vigilance", text: "Détendu, équilibré ou strict : choisissez à partir de quand Sentinelle vous prévient." },
  { href: "/settings/equipe", icon: Users, title: "Mon équipe", text: "Qui utilise Sentinelle, et qui est absent (une demande urgente pendant des congés est suspecte)." },
  { href: "/import", icon: Upload, title: "Importer mes fournisseurs", text: "Le fichier des écritures comptables (FEC) de votre comptable : fournisseurs et habitudes de paiement en une fois, puis invitation au réseau." },
];

// Pour les plus grandes structures, les éditeurs et les DSI
const ADVANCED: Section[] = [
  { href: "/settings/api", icon: Braces, title: "API et intégrations", text: "Clés d'API, webhooks, documentation pour brancher un CRM ou un ERP." },
  { href: "/rules", icon: SlidersHorizontal, title: "Règles de détection en détail", text: "Signaux, poids, formule du score, activation règle par règle." },
  { href: "/settings/contexte", icon: BookOpen, title: "Ce que savent les agents", text: "Le contexte de votre entreprise que le chef d'orchestre consulte à chaque analyse." },
];

/** Réglages : l'essentiel d'abord (mode TPE automatique sous 10 personnes), le reste replié. */
export default async function SettingsPage() {
  const { simple, headcount } = await getSimpleMode();
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 py-6 xl:px-8">
      <PageHeader title="Réglages" description="Configurez Sentinelle une fois, il veille ensuite en arrière-plan." />

      <div className="stagger grid gap-4 md:grid-cols-2">
        {(simple ? ESSENTIALS : [...ESSENTIALS, ...ADVANCED]).map((s) => <Card key={s.title} {...s} />)}
      </div>

      {simple && (
        <details className="group rounded-2xl border bg-card">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4">
            <span className="flex-1">
              <span className="font-semibold text-slate-800">Réglages avancés</span>
              <span className="block text-sm text-slate-500">
                Vous êtes {headcount} : Sentinelle affiche l&apos;essentiel. API et règles détaillées sont ici, si besoin.
              </span>
            </span>
            <ChevronDown className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
          </summary>
          <div className="grid gap-4 border-t border-slate-100 p-5 md:grid-cols-2">
            {ADVANCED.map((s) => <Card key={s.title} {...s} />)}
          </div>
        </details>
      )}
    </div>
  );
}

function Card({ href, icon: Icon, title, text }: Section) {
  return (
    <Link href={href} className="lift group flex items-center gap-4 rounded-2xl border bg-card p-5 hover:border-brand-200 hover:shadow-soft">
      <span className="rounded-2xl bg-brand-50 p-3 text-brand-600"><Icon className="h-5 w-5" /></span>
      <div className="flex-1">
        <p className="font-semibold text-slate-900">{title}</p>
        <p className="text-sm text-slate-500">{text}</p>
      </div>
      <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
    </Link>
  );
}
