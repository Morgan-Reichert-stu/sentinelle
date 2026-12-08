"use client";

import { useState } from "react";
import { BorderBeam } from "@/components/ui/border-beam";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/**
 * Vérification en direct (sans compte) : shadcn/ui Card, Input, Button, Badge + Magic UI Border Beam.
 * Appelle la vraie route publique /api/try (limitée par IP). Couleurs : vert = vérifié, ambre/rouge = vraie alerte.
 */
type Result = { verdict: "ok" | "caution" | "danger"; title: string; display: string; reasons: { tone: "ok" | "warn" | "bad"; text: string }[] };
const LOOK = {
  ok: { label: "Rien d'anormal", cls: "bg-[#E7F5EE] text-[#0B5D40]" },
  caution: { label: "À vérifier", cls: "bg-amber-50 text-[#8A3F05]" },
  danger: { label: "Danger", cls: "bg-red-50 text-[#912018]" },
} as const;

export function LiveCheck() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setRes(null);
    try {
      const r = await fetch("/api/try", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q }) });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? "Vérification indisponible pour l'instant.");
      else setRes(j as Result);
    } catch {
      setErr("Vérification indisponible pour l'instant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="relative overflow-hidden border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl text-[#0B1B3F]">Un doute ? Vérifiez maintenant</CardTitle>
        <CardDescription className="text-slate-600">Collez un IBAN, une adresse mail, un numéro de téléphone ou un site. Sans compte, réponse immédiate.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={run} className="flex flex-col gap-3 sm:flex-row" role="search" aria-label="Vérifier un IBAN, un mail, un numéro ou un site">
          <label htmlFor="v3-check" className="sr-only">IBAN, mail, numéro ou site</label>
          <Input id="v3-check" value={q} onChange={(e) => setQ(e.target.value)} placeholder="FR76 …, nom@fournisseur.fr, 06 …" className="h-12 flex-1 font-mono text-base" autoComplete="off" />
          <Button type="submit" disabled={busy || q.trim().length < 3} className="h-12 bg-[#1A56CF] px-6 text-base text-white hover:bg-[#1546AB]">
            {busy ? "Vérification…" : "Vérifier"}
          </Button>
        </form>
        <div aria-live="polite" className="mt-4 min-h-6">
          {err && <p className="text-sm text-[#912018]">{err}</p>}
          {res && (
            <div className="space-y-2">
              <p className="flex flex-wrap items-center gap-2">
                <Badge className={`${LOOK[res.verdict].cls} border-0`}>{LOOK[res.verdict].label}</Badge>
                <span className="font-medium text-[#0B1B3F]">{res.title}</span>
                <span className="font-mono text-sm text-slate-500">{res.display}</span>
              </p>
              <ul className="space-y-1 text-sm text-slate-700">
                {res.reasons.map((r) => (
                  <li key={r.text} className="flex gap-2">
                    <span aria-hidden className={r.tone === "ok" ? "text-[#0F8A5F]" : r.tone === "warn" ? "text-[#B45309]" : "text-[#B42318]"}>●</span>
                    {r.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </CardContent>
      <BorderBeam size={120} duration={9} colorFrom="#1A56CF" colorTo="#0F8A5F" />
    </Card>
  );
}
