"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

const TABS = [
  { href: "/reseau", label: "Vue d'ensemble", exact: true },
  { href: "/reseau/certification", label: "Certification" },
  { href: "/reseau/page-entreprise", label: "Ma page" },
  { href: "/reseau/badge", label: "Badge" },
  { href: "/reseau/demandes", label: "Demandes reçues" },
];

export function NetworkTabs({ pending }: { pending: number }) {
  const pathname = usePathname();
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-100">
      {TABS.map(({ href, label, exact }) => {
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
            {href === "/reseau/demandes" && pending > 0 && <span className="rounded-md bg-brand-100 px-1.5 text-xs font-bold text-brand-800">{pending}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
