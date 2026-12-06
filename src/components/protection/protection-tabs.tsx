"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/protection", label: "Base de menaces", exact: true },
  { href: "/protection/domaines", label: "Domaines surveillés" },
  { href: "/protection/pieges", label: "Pièges" },
  { href: "/protection/formations", label: "Formations" },
  { href: "/protection/indicateurs", label: "Indicateurs" },
];

export function ProtectionTabs({ badges, simple = false }: { badges: Record<string, number>; simple?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto border-b">
      {TABS.filter((t) => !(simple && t.href === "/protection/indicateurs")).map(({ href, label, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2 whitespace-nowrap border-b-[3px] px-3 py-2.5 text-sm font-medium",
              active ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-900",
            )}
          >
            {label}
            {badges[href] ? <span className="rounded-md bg-brand-100 px-1.5 text-xs font-bold text-brand-800">{badges[href]}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
