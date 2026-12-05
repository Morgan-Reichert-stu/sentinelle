"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Building2, Inbox, LayoutGrid, ShieldCheck } from "lucide-react";
import { cn } from "@/components/ui";

const TABS = [
  { href: "/reseau", label: "Vue d'ensemble", icon: LayoutGrid, exact: true },
  { href: "/reseau/certification", label: "Certification", icon: BadgeCheck },
  { href: "/reseau/page-entreprise", label: "Ma page", icon: Building2 },
  { href: "/reseau/badge", label: "Badge pour mon site", icon: ShieldCheck },
  { href: "/reseau/demandes", label: "Historique des demandes", icon: Inbox },
];

export function NetworkTabs({ pending }: { pending: number }) {
  const pathname = usePathname();
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-100">
      {TABS.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2 whitespace-nowrap border-b-[3px] px-4 py-2.5 text-sm font-medium",
              active ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:bg-surface-2",
            )}
          >
            <Icon className="h-4 w-4" /> {label}
            {href === "/reseau/demandes" && pending > 0 && <span className="rounded-full bg-brand-100 px-1.5 text-xs font-bold text-brand-800">{pending}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
