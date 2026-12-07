"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

/**
 * CONNEXION EN UN CLIC : Google (Workspace) et Microsoft (365), adresse professionnelle uniquement
 * (contrôlée au retour). Règle de l'équipe : on n'affiche que ce qui existe. Les boutons n'apparaissent
 * que si le fournisseur est réellement activé sur le serveur d'authentification ; sinon, rien.
 * ProConnect (identité professionnelle de l'État) attend une convention avec l'administration : pas de bouton.
 */
type Provider = "google" | "azure";

export function SocialLogin({ next, logos }: { next?: string; logos: { google: ReactNode; microsoft: ReactNode } }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<Record<string, boolean> | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! } })
      .then((r) => r.json())
      .then((s: { external?: Record<string, boolean> }) => alive && setEnabled(s.external ?? {}))
      .catch(() => alive && setEnabled({}));
    return () => { alive = false; };
  }, []);

  const start = async (provider: Provider) => {
    setBusy(provider);
    try {
      await createClient().auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next ?? "/")}`,
          scopes: provider === "azure" ? "email" : undefined,
        },
      });
    } catch {
      toast.error("Connexion impossible pour le moment. Recevez plutôt un code sur votre adresse professionnelle.");
      setBusy(null);
    }
  };

  const providers = ([
    { id: "google", label: "Google", logo: logos.google },
    { id: "azure", label: "Microsoft", logo: logos.microsoft },
  ] as const).filter((p) => enabled?.[p.id]);
  if (!providers.length) return null;

  const btn = "flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-white text-sm font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-60";
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3 pb-1 text-xs text-slate-500">
        <span aria-hidden className="h-px flex-1 bg-slate-200" /> ou <span aria-hidden className="h-px flex-1 bg-slate-200" />
      </div>
      <div className={providers.length > 1 ? "grid grid-cols-2 gap-2.5" : ""}>
        {providers.map((p) => (
          <button key={p.id} type="button" disabled={!!busy} onClick={() => start(p.id)} className={btn}>
            {busy === p.id ? <Loader2 aria-hidden className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : p.logo} {p.label}
          </button>
        ))}
      </div>
      <p className="text-center text-xs text-slate-500">Comptes professionnels uniquement.</p>
    </div>
  );
}
