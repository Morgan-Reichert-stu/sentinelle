"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LifeBuoy, Siren, Briefcase, Building2, Inbox, LayoutDashboard, Settings, ShieldCheck, Users } from "lucide-react";
import type { ModuleDefinition } from "@/core/modules/registry";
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
        href="/support"
        aria-current={pathname.startsWith("/support") ? "page" : undefined}
        className={cn(
          "mt-auto flex h-10 items-center gap-4 rounded-r-full pl-6 pr-4 text-sm transition",
          pathname.startsWith("/support") ? "bg-select font-semibold text-brand-900" : "text-slate-700 hover:bg-surface-2",
        )}
      >
        <LifeBuoy className="h-[18px] w-[18px]" strokeWidth={1.8} /> Aide et support
      </Link>
      {/* Urgence : toujours à portée, quel que soit l'écran */}
      <Link
        href="/urgence"
        aria-current={pathname.startsWith("/urgence") ? "page" : undefined}
        className={cn(
          "mb-2 ml-3 mr-1 mt-2 flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition",
          pathname.startsWith("/urgence") ? "bg-red-600 text-white" : "text-red-700 ring-1 ring-red-200 hover:bg-red-50",
        )}
      >
        <Siren className="h-5 w-5" /> J&apos;ai payé un fraudeur
      </Link>
    </nav>
  );
}
