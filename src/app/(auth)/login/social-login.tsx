"use client";

import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

/**
 * CONNEXION EN UN CLIC : Google (Workspace), Microsoft (365) et ProConnect (identité
 * professionnelle de l'État). Adresse professionnelle uniquement (contrôlée au retour).
 * Si le fournisseur n'est pas encore activé sur le serveur, on le dit clairement au lieu
 * d'afficher une erreur technique.
 */
type Provider = "google" | "azure";

export function SocialLogin({ next, logos }: { next?: string; logos: { google: ReactNode; microsoft: ReactNode } }) {
  const [busy, setBusy] = useState<string | null>(null);

  const start = async (provider: Provider, label: string) => {
    setBusy(provider);
    try {
      const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      const res = await fetch(`${base}/auth/v1/settings`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! } });
      const settings = (await res.json()) as { external?: Record<string, boolean> };
      if (!settings.external?.[provider]) {
        toast.info(`La connexion avec ${label} sera activée au lancement. En attendant, recevez un code sur votre adresse professionnelle.`);
        setBusy(null);
        return;
      }
      await createClient().auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next ?? "/")}`,
          scopes: provider === "azure" ? "email" : undefined,
        },
      });
    } catch {
      toast.error("Connexion impossible pour le moment.");
      setBusy(null);
    }
  };

  const btn = "flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-white text-sm font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60";
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3 pb-1 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" /> ou <span className="h-px flex-1 bg-slate-200" />
      </div>
      <button
        type="button"
        onClick={() => toast.info("ProConnect, l'identité professionnelle de l'État : connexion disponible dès la signature de la convention avec l'administration.")}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-full bg-[#000091] px-5 text-[15px] font-semibold text-white transition hover:bg-[#1212ff] active:scale-[0.98]"
      >
        {/* Logo officiel ProConnect */}
        {/* eslint-disable-next-line @next/next/no-img-element -- petite image statique */}
        <img src="/logos/proconnect-logo.png" alt="" className="h-8 w-8 rounded-md" />
        S&apos;identifier avec ProConnect
      </button>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" disabled={!!busy} onClick={() => start("google", "Google")} className={btn}>
          {busy === "google" ? <Loader2 className="h-4 w-4 animate-spin" /> : logos.google} Google
        </button>
        <button type="button" disabled={!!busy} onClick={() => start("azure", "Microsoft")} className={btn}>
          {busy === "azure" ? <Loader2 className="h-4 w-4 animate-spin" /> : logos.microsoft} Microsoft
        </button>
      </div>
      <p className="text-center text-[11px] text-slate-400">Comptes professionnels uniquement.</p>
    </div>
  );
}
