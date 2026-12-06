import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { requireSuperAdmin } from "@/core/admin/platform";
import { AdminTabs } from "./tabs";

export const metadata: Metadata = { title: "Administration" };
export const dynamic = "force-dynamic";

/** ADMINISTRATION DE LA PLATEFORME — réservée aux adresses autorisées (sinon 404). */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSuperAdmin();
  return (
    <div className="console min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-6 py-3">
          <Logo />
          <span className="flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
            <ShieldCheck className="size-3.5" /> Administration
          </span>
          <AdminTabs />
          <div className="ml-auto flex items-center gap-4 text-xs text-muted-foreground">
            <span className="hidden sm:inline">{session.member.fullName}</span>
            <Link href="/" className="flex items-center gap-1 font-medium text-foreground hover:underline">
              <ArrowLeft className="size-3.5" /> Retour à la console
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}
