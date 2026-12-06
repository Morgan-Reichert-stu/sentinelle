import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Braces, Plug, SlidersHorizontal, Upload, Users } from "lucide-react";
import { PageHeader, cn } from "@/components/ui";

export const metadata: Metadata = { title: "Réglages" };

const SECTIONS = [
  { href: "/connectors", icon: Plug, title: "Connecteurs", text: "Brancher Sentinelle sur votre messagerie, votre banque, votre compta et votre CRM.", ready: true },
  { href: "/settings/api", icon: Braces, title: "API et intégrations", text: "Clés d'API, outils connectés, documentation pour brancher un CRM ou un ERP.", ready: true },
  { href: "/import", icon: Upload, title: "Importer des données", text: "Reprendre vos fournisseurs et votre historique (FEC, CSV, Excel).", ready: true },
  { href: "/rules", icon: SlidersHorizontal, title: "Règles de détection", text: "Comment Sentinelle évalue le risque : signaux, poids, seuils.", ready: true },
  { href: "/settings/contexte", icon: BookOpen, title: "Ce que savent les agents", text: "Le contexte de votre entreprise que le chef d'orchestre consulte à chaque analyse.", ready: true },
  { href: "/settings/equipe", icon: Users, title: "Équipe et rôles", text: "Membres, hiérarchie, plafonds, absences, destinataires des alertes, logiciel RH.", ready: true },
];

/** Réglages : tout ce qui se configure, regroupé au même endroit. */
export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-6 xl:px-8">
      <PageHeader title="Réglages" description="Configurez Sentinelle une fois, il veille ensuite en arrière-plan." />
      <div className="grid gap-4 md:grid-cols-2">
        {SECTIONS.map(({ href, icon: Icon, title, text, ready }) => {
          const body = (
            <>
              <span className="rounded-2xl bg-brand-50 p-3 text-brand-600"><Icon className="h-5 w-5" /></span>
              <div className="flex-1">
                <p className="flex items-center gap-2 font-semibold text-slate-900">
                  {title}
                  {!ready && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">Bientôt</span>}
                </p>
                <p className="text-sm text-slate-500">{text}</p>
              </div>
              {ready && <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />}
            </>
          );
          return ready ? (
            <Link key={title} href={href} className="group flex items-center gap-4 rounded-2xl border bg-card p-5 transition hover:border-brand-200 hover:shadow-soft">{body}</Link>
          ) : (
            <div key={title} className={cn("flex items-center gap-4 rounded-2xl border bg-card p-5 opacity-70")}>{body}</div>
          );
        })}
      </div>
    </div>
  );
}
