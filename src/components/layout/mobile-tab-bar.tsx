"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Building2, Inbox, LayoutDashboard, Menu, MonitorPlay, Search, Settings, ShieldCheck, Users } from "lucide-react";
import type { ModuleDefinition } from "@/core/modules/registry";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/components/ui";

const ICONS = { LayoutDashboard, Inbox, Users, ShieldCheck, Building2, Settings, Briefcase };
const PRIMARY = ["dashboard", "inbox", "partners", "protection"];

function isActive(m: ModuleDefinition, pathname: string) {
  if (m.href === "/") return pathname === "/";
  if ((m.matches ?? []).some((p) => pathname.startsWith(p))) return true;
  if (m.id === "company") return pathname.startsWith("/reseau") && !pathname.startsWith("/reseau/entreprises");
  return pathname.startsWith(m.href);
}

/**
 * NAVIGATION MOBILE (et application installée) : barre d'onglets en bas,
 * zones de toucher larges, marge de l'encoche respectée. Le reste dans « Plus ».
 */
export function MobileTabBar({ modules, badges }: { modules: ModuleDefinition[]; badges: Record<string, number> }) {
  const pathname = usePathname();
  // Partenaire (cabinet, banque…) : le portefeuille remplace « Protection » dans la barre
  const primaryIds = modules.some((m) => m.id === "portfolio") ? ["dashboard", "portfolio", "inbox", "partners"] : PRIMARY;
  const primary = primaryIds.map((id) => modules.find((m) => m.id === id)).filter((m): m is ModuleDefinition => !!m);
  const more = modules.filter((m) => !primaryIds.includes(m.id));
  const moreActive = more.some((m) => isActive(m, pathname));

  const tab = (active: boolean) =>
    cn("relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-medium transition", active ? "text-brand-700" : "text-slate-500");

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-1.5 backdrop-blur lg:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <ul className="flex">
        {primary.map((m) => {
          const Icon = ICONS[m.icon];
          const active = isActive(m, pathname);
          const badge = badges[m.id];
          return (
            <li key={m.id} className="flex flex-1">
              <Link href={m.href} aria-current={active ? "page" : undefined} className={tab(active)}>
                <span className={cn("flex h-8 w-14 items-center justify-center rounded-full transition", active && "bg-select")}>
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
                </span>
                {m.name}
                {badge ? <span className="absolute right-[calc(50%-1.6rem)] top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{badge}</span> : null}
              </Link>
            </li>
          );
        })}
        <li className="flex flex-1">
          <Sheet>
            <SheetTrigger className={tab(moreActive)}>
              <span className={cn("flex h-8 w-14 items-center justify-center rounded-full", moreActive && "bg-select")}><Menu className="h-5 w-5" /></span>
              Plus
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl pb-[max(1rem,env(safe-area-inset-bottom))]">
              <SheetHeader><SheetTitle>Plus</SheetTitle></SheetHeader>
              <ul className="grid gap-1 px-4">
                {more.map((m) => {
                  const Icon = ICONS[m.icon];
                  return (
                    <li key={m.id}>
                      <Link href={m.href} className={cn("flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base", isActive(m, pathname) ? "bg-select font-semibold text-brand-900" : "hover:bg-surface-2")}>
                        <Icon className="h-5 w-5" /> {m.name}
                      </Link>
                    </li>
                  );
                })}
                <li><Link href="/annuaire" className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base hover:bg-surface-2"><Search className="h-5 w-5" /> Annuaire des entreprises</Link></li>
                <li><Link href="/demo" className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base text-brand-700 hover:bg-surface-2"><MonitorPlay className="h-5 w-5" /> Bureau simulé</Link></li>
              </ul>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </nav>
  );
}
