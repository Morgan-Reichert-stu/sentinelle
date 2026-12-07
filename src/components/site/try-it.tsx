"use client";

import { useState } from "react";
import { AlertTriangle, BadgeCheck, CircleHelp, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** Essai en direct : la vraie vérification de Sentinelle, sans compte (route /api/try, limitée). */
type Result = { verdict: "ok" | "caution" | "danger"; title: string; display: string; reasons: { tone: "ok" | "warn" | "bad"; text: string }[]; demo: boolean };

const EXAMPLES = [
  { label: "trr-transport.fr", hint: "le faux" },
  { label: "trr-transports.fr", hint: "le vrai" },
  { label: "06 12 98 44 10", hint: "un numéro" },
];

const LOOK = {
  danger: { icon: AlertTriangle, box: "border-red-200 bg-red-50", title: "text-red-800", iconCls: "text-red-600" },
  caution: { icon: CircleHelp, box: "border-amber-200 bg-amber-50", title: "text-amber-900", iconCls: "text-amber-600" },
  ok: { icon: BadgeCheck, box: "border-emerald-200 bg-emerald-50", title: "text-emerald-800", iconCls: "text-emerald-600" },
} as const;

export function TryIt() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function check(value: string) {
    const v = value.trim();
    if (!v) return;
    setQ(v);
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/try", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: v }) });
      const data = await r.json();
      if (!r.ok) { setRes(null); setError(data.error ?? "Vérification impossible."); }
      else setRes(data);
    } catch {
      setError("Vérification impossible pour l'instant.");
    } finally {
      setBusy(false);
    }
  }

  const look = res ? LOOK[res.verdict] : null;
  return (
    <div className="mx-auto max-w-2xl">
      <form onSubmit={(e) => { e.preventDefault(); check(q); }} className="flex gap-2 rounded-full border border-slate-300 bg-white p-1.5 shadow-sm focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-600/10">
        <label htmlFor="try-input" className="sr-only">IBAN, adresse mail, numéro ou site à vérifier</label>
        <Search className="ml-3 h-5 w-5 shrink-0 self-center text-slate-400" />
        <input
          id="try-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Collez un IBAN, une adresse mail, un numéro ou un site"
          className="min-w-0 flex-1 bg-transparent px-1 text-[15px] text-slate-900 outline-none placeholder:text-slate-400"
        />
        <button disabled={busy || !q.trim()} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Vérifier
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
        <span className="text-slate-500">Essayez :</span>
        {EXAMPLES.map((e) => (
          <button key={e.label} type="button" onClick={() => check(e.label)} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700 transition-colors hover:border-brand-300 hover:text-brand-800">
            {e.label} <span className="text-slate-400">· {e.hint}</span>
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-6 min-h-[1px]">
        {error && <p className="text-center text-sm text-red-700">{error}</p>}
        {res && look && (
          <div key={res.display + res.verdict} className={cn("rounded-xl border p-5 text-left animate-in fade-in-0 slide-in-from-bottom-1 duration-200", look.box)}>
            <div className="flex items-start gap-3">
              <look.icon className={cn("mt-0.5 h-6 w-6 shrink-0", look.iconCls)} />
              <div className="min-w-0">
                <p className={cn("font-semibold", look.title)}>{res.title}</p>
                <p className="mt-0.5 truncate text-sm text-slate-500">{res.display}</p>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {res.reasons.map((r) => (
                <li key={r.text} className="flex gap-2">
                  <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", r.tone === "bad" ? "bg-red-600" : r.tone === "warn" ? "bg-amber-500" : "bg-emerald-600")} />
                  {r.text}
                </li>
              ))}
            </ul>
            {res.demo && <p className="mt-3 text-xs text-slate-500">Vérifié comme si vous étiez Nova Services, l&apos;entreprise de démonstration (données fictives).</p>}
          </div>
        )}
      </div>
    </div>
  );
}
