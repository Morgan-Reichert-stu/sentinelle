"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

const TABS = [
  { href: "/admin", label: "Vue d'ensemble" },
  { href: "/admin/agents", label: "Agents IA" },
];

export function AdminTabs() {
  const path = usePathname();
  return (
    <nav className="flex gap-1" aria-label="Administration">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined} className={cn("rounded-full px-3 py-1.5 text-sm font-medium transition", path === t.href ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:text-foreground")}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
