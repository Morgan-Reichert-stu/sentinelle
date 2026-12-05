"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MonitorPlay, Network, Plug, Settings, ShieldAlert, SlidersHorizontal, Upload, Users } from "lucide-react";
import type { ModuleDefinition } from "@/core/modules/registry";
import { cn } from "@/components/ui";

const ICONS = { LayoutDashboard, Users, ShieldAlert, Upload, Settings, Plug, SlidersHorizontal, Network };

export function SidebarNav({ modules, badges }: { modules: ModuleDefinition[]; badges: Record<string, number> }) {
  const pathname = usePathname();
  const groups: ModuleDefinition["section"][] = ["main", "security", "admin"];
  return (
    <nav className="flex-1 overflow-y-auto pr-3">
      {groups.map((section, i) => {
        const items = modules.filter((m) => m.section === section);
        if (!items.length) return null;
        return (
          <ul key={section} className={cn("space-y-0.5", i > 0 && "mt-3 border-t border-slate-200 pt-3")}>
            {items.map((m) => {
              const Icon = ICONS[m.icon];
              const active = m.href === "/" ? pathname === "/" : pathname.startsWith(m.href);
              const badge = badges[m.id];
              return (
                <li key={m.id}>
                  <Link
                    href={m.href}
                    className={cn(
                      "flex h-9 items-center gap-4 rounded-r-full pl-6 pr-4 text-sm transition",
                      active ? "bg-select font-semibold text-brand-900" : "text-slate-700 hover:bg-surface-2",
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                    <span className="flex-1">{m.name}</span>
                    {badge ? (
                      <span className={cn("text-xs", active ? "font-bold" : "font-semibold", (m.id === "alerts" || m.id === "network") && "text-red-600")}>
                        {badge}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        );
      })}
      <Link
        href="/demo"
        className="ml-3 mt-6 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-float transition hover:brightness-110"
      >
        <MonitorPlay className="h-5 w-5" />
        <span className="leading-tight">
          Lancer la démo
          <span className="block text-[11px] font-normal text-brand-100">Sentinelle dans les outils du quotidien</span>
        </span>
      </Link>
    </nav>
  );
}
