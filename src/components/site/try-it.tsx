"use client";

import { useRef, useState } from "react";
import { AlertTriangle, BadgeCheck, CircleHelp, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Essai en direct : la vraie vérification de Sentinelle, sans compte (route /api/try, limitée).
 * Variante « hero » (sur le bleu nuit, en ouverture du site) ou « light » (sur fond clair).
 */
type Result = { verdict: "ok" | "caution" | "danger"; title: string; display: string; reasons: { tone: "ok" | "warn" | "bad"; text: string }[]; demo: boolean };

const EXAMPLES = [
  { value: "trr-transport.fr", label: "un faux site de fournisseur" },
  { value: "trr-transports.fr", label: "le vrai" },
  { value: "06 12 98 44 10", label: "un numéro de rappel" },
];

const LOOK = {
  danger: { icon: AlertTriangle, box: "border-red-200 bg-red-50", title: "text-red-800", iconCls: "text-red-600" },
  caution: { icon: CircleHelp, box: "border-amber-200 bg-amber-50", title: "text-amber-900", iconCls: "text-amber-600" },
  ok: { icon: BadgeCheck, box: "border-emerald-200 bg-emerald-50", title: "text-emerald-800", iconCls: "text-emerald-600" },
} as const;

export function TryIt({ variant = "light" }: { variant?: "light" | "hero" }) {
  const hero = variant === "hero";
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function check(value: string) {
    const v = value.trim();
    if (!v) {
      setRes(null);
      setError("Collez d'abord un IBAN, une adresse mail, un numéro ou un site.");
      input.current?.focus();
      return;
    }
    setQ(v);
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/try", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: v }) });
      const data = await r.json();
      if (!r.ok) { setRes(null); setError(data.error ?? "Vérification impossible. Réessayez dans un instant."); }
      else setRes(data);
    } catch {
      setError("Vérification impossible pour l'instant. Vérifiez votre connexion, puis réessayez.");
    } finally {
      setBusy(false);
    }
  }

  const look = res ? LOOK[res.verdict] : null;
  return (
    <div className={cn(!hero && "mx-auto max-w-2xl")}>
      <form onSubmit={(e) => { e.preventDefault(); check(q); }} noValidate>
        {/* Dans le hero, la consigne est lue par les lecteurs d'écran mais pas affichée : le champ se suffit (page moins chargée) */}
        <label htmlFor="try-input" className={cn(hero ? "sr-only" : "mb-2 block text-sm font-medium text-slate-700")}>
          Un doute sur un IBAN, une adresse mail, un numéro ou un site ? Vérifiez-le ici, sans compte.
        </label>
        <div className={cn("flex gap-2 rounded-full border bg-white p-1.5 shadow-sm focus-within:ring-4", hero ? "border-white focus-within:ring-white/30" : "border-slate-300 focus-within:border-brand-600 focus-within:ring-brand-600/10")}>
          <Search aria-hidden className="ml-3 h-5 w-5 shrink-0 self-center text-slate-500" />
          <input
            ref={input}
            id="try-input"
            name="q"
            value={q}
            onChange={(e) => { setQ(e.target.value); if (error) setError(null); }}
            placeholder={hero ? "Collez un IBAN, une adresse mail ou un site…" : "FR76 3000 6000…, compta@fournisseur.fr…"}
            autoComplete="off"
            spellCheck={false}
            aria-describedby={error ? "try-error" : undefined}
            aria-invalid={!!error || undefined}
            className="min-w-0 flex-1 bg-transparent px-1 text-base text-slate-900 outline-none placeholder:text-slate-500"
          />
          <button type="submit" disabled={busy} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-70">
            {busy ? <><Loader2 aria-hidden className="h-4 w-4 animate-spin motion-reduce:animate-none" /> Vérification…</> : "Vérifier"}
          </button>
        </div>
      </form>

      {hero ? (
        <p className="mt-3 text-sm text-brand-100">
          Exemple&nbsp;:{" "}
          <button type="button" onClick={() => check(EXAMPLES[0].value)} className="rounded font-medium text-white underline underline-offset-4 hover:text-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            {EXAMPLES[0].label}<span className="sr-only"> : {EXAMPLES[0].value}</span>
          </button>
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="text-slate-600">Essayez avec</span>
          {EXAMPLES.map((e) => (
            <button
              key={e.value}
              type="button"
              onClick={() => check(e.value)}
              className="min-h-9 rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700 transition-colors hover:border-brand-300 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
            >
              {e.label}
              <span className="sr-only"> : {e.value}</span>
            </button>
          ))}
        </div>
      )}

      <div aria-live="polite" className="mt-4">
        {error && <p id="try-error" className={cn("text-sm", hero ? "font-medium text-amber-200" : "text-red-700")}>{error}</p>}
        {res && look && (
          <div key={res.display + res.verdict} className={cn("rounded-xl border p-5 text-left", look.box)}>
            <div className="flex items-start gap-3">
              <look.icon aria-hidden className={cn("mt-0.5 h-6 w-6 shrink-0", look.iconCls)} />
              <div className="min-w-0">
                <p className={cn("font-semibold", look.title)}>{res.title}</p>
                <p className="mt-0.5 break-all text-sm text-slate-600">{res.display}</p>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {res.reasons.map((r) => (
                <li key={r.text} className="flex gap-2">
                  <span aria-hidden className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", r.tone === "bad" ? "bg-red-600" : r.tone === "warn" ? "bg-amber-500" : "bg-emerald-600")} />
                  {r.text}
                </li>
              ))}
            </ul>
            {res.demo && <p className="mt-3 text-xs text-slate-600">Vérifié comme si vous étiez Nova Services, l&apos;entreprise de démonstration (données fictives).</p>}
          </div>
        )}
      </div>
    </div>
  );
}
