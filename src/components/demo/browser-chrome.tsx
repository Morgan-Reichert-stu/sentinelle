"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, FileText, Globe, Landmark, Lock, Mail, Plus, RotateCw, ShieldCheck, X } from "lucide-react";
import { cn } from "@/components/ui";

const TABS = [
  { href: "/demo/mail", title: "Messagerie — Boîte de réception", icon: Mail, url: "mail.nova-services.fr/boite-de-reception" },
  { href: "/demo/agenda", title: "Agenda de l'équipe", icon: CalendarDays, url: "agenda.nova-services.fr/semaine" },
  { href: "/demo/banque", title: "Banque Pro — Espace entreprise", icon: Landmark, url: "pro.banque-exemple.fr/entreprise/comptes" },
  { href: "/demo/factures", title: "Factures reçues — Plateforme agréée", icon: FileText, url: "factures.plateforme-exemple.fr/recues" },
  { href: "/demo/site/officiel", title: "Transports Rapides du Rhône", icon: Globe, url: "www.trr-transports.fr/contact" },
  { href: "/demo/site/copie", title: "Transports Rapides du Rhône", icon: Globe, url: "www.trr-transport.fr/reglement" },
];

/** Barre d'onglets + barre d'adresse d'un navigateur générique (bureau simulé). */
export function BrowserChrome({ sentinelleOn, alertCount }: { sentinelleOn: boolean; alertCount: number }) {
  const pathname = usePathname();
  const active = TABS.find((t) => pathname.startsWith(t.href)) ?? TABS[0];

  return (
    <div className="select-none bg-slate-200/90">
      {/* Onglets */}
      <div className="flex items-end gap-1 px-3 pt-2">
        <div className="mr-3 flex gap-1.5 pb-2.5">
          <span className="h-3 w-3 rounded-full bg-red-400" />
          <span className="h-3 w-3 rounded-full bg-amber-400" />
          <span className="h-3 w-3 rounded-full bg-emerald-400" />
        </div>
        {TABS.map((t) => {
          const isActive = t === active;
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "group flex w-44 min-w-0 items-center gap-2 rounded-t-xl px-3 py-2 text-xs transition",
                isActive ? "bg-white text-slate-800" : "text-slate-600 hover:bg-white/60",
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 truncate">{t.title}</span>
              <X className="h-3 w-3 opacity-40" />
            </Link>
          );
        })}
        <span className="mb-1.5 ml-1 rounded-full p-1 text-slate-500"><Plus className="h-4 w-4" /></span>
      </div>

      {/* Barre d'adresse */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
        <ArrowLeft className="h-4 w-4 text-slate-400" />
        <ArrowRight className="h-4 w-4 text-slate-300" />
        <RotateCw className="h-4 w-4 text-slate-400" />
        <div className="ml-1 flex flex-1 items-center gap-2 rounded-full bg-slate-100 px-4 py-1.5 text-[13px] text-slate-600">
          <Lock className="h-3.5 w-3.5 text-slate-400" />
          <span>https://{active.url}</span>
        </div>
        {/* Icône de l'extension Sentinelle */}
        <div
          title={sentinelleOn ? "Extension Sentinelle active" : "Extension Sentinelle désactivée"}
          className={cn(
            "relative flex h-8 w-8 items-center justify-center rounded-full transition",
            sentinelleOn ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-400",
          )}
        >
          <ShieldCheck className="h-4 w-4" />
          {sentinelleOn && alertCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
              {alertCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
