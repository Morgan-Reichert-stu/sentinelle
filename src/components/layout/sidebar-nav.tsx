"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Building2, Inbox, LayoutDashboard, MonitorPlay, Settings, ShieldCheck, Users } from "lucide-react";
import type { ModuleDefinition } from "@/core/modules/registry";
import { MadeInFrance } from "@/components/made-in-france";
import { cn } from "@/components/ui";

const ICONS = { LayoutDashboard, Inbox, Users, ShieldCheck, Building2, Settings, Briefcase };

function isActive(m: ModuleDefinition, pathname: string) {
  if (m.href === "/") return pathname === "/";
  if ((m.matches ?? []).some((p) => pathname.startsWith(p))) return true;
  // « Mon entreprise » couvre /reseau sauf les pages partenaires
  if (m.id === "company") return pathname.startsWith("/reseau") && !pathname.startsWith("/reseau/entreprises");
  return pathname.startsWith(m.href);
}

export function SidebarNav({ modules, badges }: { modules: ModuleDefinition[]; badges: Record<string, number> }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-1 flex-col overflow-y-auto pr-3">
      <ul className="space-y-0.5">
        {modules.map((m) => {
          const Icon = ICONS[m.icon];
          const active = isActive(m, pathname);
          const badge = badges[m.id];
          return (
            <li key={m.id}>
              <Link
                href={m.href}
                className={cn(
                  "flex h-10 items-center gap-4 rounded-r-full pl-6 pr-4 text-sm transition",
                  active ? "bg-select font-semibold text-brand-900" : "text-slate-700 hover:bg-surface-2",
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                <span className="flex-1">{m.name}</span>
                {badge ? (
                  <span className={cn("flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold", active ? "bg-brand-700 text-white" : "bg-brand-100 text-brand-800")}>
                    {badge}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        href="/demo"
        className="ml-3 mt-auto flex items-center gap-3 rounded-2xl border border-dashed border-brand-300 px-4 py-3 text-sm font-medium text-brand-700 transition hover:bg-brand-50"
      >
        <MonitorPlay className="h-5 w-5" />
        <span className="leading-tight">
          Bureau simulé
          <span className="block text-xs font-normal text-slate-500">Voir Sentinelle dans les outils du quotidien</span>
        </span>
      </Link>
      <MadeInFrance className="ml-3 mt-3 px-4" />
    </nav>
  );
}
