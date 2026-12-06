import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Power } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { isSentinelleOn } from "@/core/demo/mode";
import { createClient } from "@/lib/supabase/server";
import { BrowserChrome } from "@/components/demo/browser-chrome";
import { AlertToaster } from "@/components/demo/alert-toaster";
import { ApprovalProvider } from "@/components/approval/approval-provider";
import { cn } from "@/components/ui";
import { toggleSentinelle } from "./actions";
import { DemoMenuServer } from "@/components/demo/demo-menu-server";

export const metadata: Metadata = { title: "Démo — bureau simulé" };

/**
 * BUREAU SIMULÉ : montre Sentinelle « en conditions réelles », intégré dans des
 * outils tiers génériques (messagerie, agenda, portail bancaire) affichés dans
 * un faux navigateur. Rien ici n'imite une marque réelle.
 */
export default async function DemoLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const on = await isSentinelleOn();
  const supabase = await createClient();
  const { count } = await supabase
    .from("alerts")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", session.organization.id)
    .eq("status", "open");

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      {/* Barre de pilotage de la démo (hors navigateur) */}
      <div className="mb-3 flex items-center gap-3 px-1 text-sm text-slate-300">
        <Link href="/" className="flex items-center gap-1.5 rounded-full px-3 py-1.5 hover:bg-white/10">
          <ArrowLeft className="h-4 w-4" /> Console Sentinelle
        </Link>
        <span className="hidden text-slate-500 md:inline">·</span>
        <span className="hidden md:inline">Bureau simulé de {session.member.fullName} — {session.organization.name}</span>
        <div className="ml-auto"><DemoMenuServer currentEmail={session.email} variant="dark" /></div>
        <form action={toggleSentinelle}>
          <button
            className={cn(
              "flex items-center gap-2.5 rounded-full py-1.5 pl-2 pr-4 text-sm font-semibold transition",
              on ? "bg-emerald-500 text-white" : "bg-white/10 text-slate-300 hover:bg-white/20",
            )}
          >
            <span className={cn("flex h-6 w-11 items-center rounded-full p-0.5 transition", on ? "justify-end bg-white/30" : "justify-start bg-black/30")}>
              <span className="h-5 w-5 rounded-full bg-white shadow" />
            </span>
            <Power className="h-4 w-4" />
            Sentinelle {on ? "activé" : "désactivé"}
          </button>
        </form>
      </div>

      {/* Fenêtre du navigateur */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <BrowserChrome sentinelleOn={on} alertCount={count ?? 0} />
        <div className="min-h-0 flex-1 overflow-hidden"><ApprovalProvider userId={session.userId}>{children}</ApprovalProvider></div>
      </div>

      {on && <AlertToaster />}
    </div>
  );
}
