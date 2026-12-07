"use client";

import { useState } from "react";
import { BadgeCheck, Building2, Landmark, ShieldCheck, Calculator } from "lucide-react";
import { Autocomplete } from "@/components/forms/autocomplete";
import { cn } from "@/components/ui";
import { FIELD } from "./company-field";

/**
 * « Qui est votre banque, votre cabinet ou votre assureur ? » avec suggestions (nom + ville).
 * Distingue clairement les partenaires Sentinelle AGRÉÉS (ils peuvent vous inscrire tout de suite)
 * des établissements pas encore partenaires (Sentinelle les contactera). Saisie libre toujours possible.
 */
type Suggestion = { siren: string | null; name: string; city: string; kind: "bank" | "accountant" | "insurer"; partner: boolean };

const KIND = {
  bank: { label: "Banque", icon: Landmark },
  accountant: { label: "Expert-comptable", icon: Calculator },
  insurer: { label: "Assureur ou courtier", icon: ShieldCheck },
} as const;

export function PartnerHintField() {
  const [value, setValue] = useState("");
  const [picked, setPicked] = useState<Suggestion | null>(null);

  return (
    <div>
      <label htmlFor="partnerHint" className="mb-1.5 block text-sm font-medium text-slate-700">
        Qui est votre banque, votre cabinet ou votre assureur&nbsp;? <span className="font-normal text-slate-500">(facultatif)</span>
      </label>
      <Autocomplete<Suggestion>
        source="partner"
        value={value}
        onChange={(v) => { setValue(v); setPicked(null); }}
        onPick={(s) => { setValue(s.city ? `${s.name}, ${s.city}` : s.name); setPicked(s); }}
        itemKey={(s) => `${s.partner ? "p" : "r"}:${s.siren ?? s.name}`}
        render={(s) => {
          const K = KIND[s.kind] ?? { label: "Établissement", icon: Building2 };
          return (
            <span className="flex items-center gap-3">
              <K.icon aria-hidden className={cn("h-4 w-4 shrink-0", s.partner ? "text-emerald-600" : "text-slate-400")} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-slate-800">{s.name}</span>
                <span className="block truncate text-xs text-slate-500">{K.label}{s.city ? ` · ${s.city}` : ""}</span>
              </span>
              {s.partner ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <BadgeCheck aria-hidden className="h-3.5 w-3.5" /> Partenaire Sentinelle
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Pas encore partenaire</span>
              )}
            </span>
          );
        }}
        inputProps={{
          id: "partnerHint",
          name: "partnerHint",
          maxLength: 120,
          placeholder: "Ex. : Crédit Mutuel Lyon, Cabinet Martin Nantes…",
          "aria-describedby": "partnerHint-msg",
          className: FIELD,
        }}
        footer="Tapez le nom et la ville. En vert : partenaires Sentinelle agréés."
      />
      {picked?.partner ? (
        <p id="partnerHint-msg" className="mt-1.5 flex items-start gap-1.5 text-xs text-emerald-800">
          <BadgeCheck aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />
          <span><span className="font-semibold">{picked.name} est partenaire Sentinelle.</span> Demandez-lui de vous inscrire depuis son espace Sentinelle : c&apos;est immédiat. Nous gardons aussi votre demande.</span>
        </p>
      ) : picked ? (
        <p id="partnerHint-msg" className="mt-1.5 text-xs text-slate-600">
          {picked.name} n&apos;est pas encore partenaire : nous le contacterons pour lui proposer de vous équiper.
        </p>
      ) : (
        <p id="partnerHint-msg" className="mt-1.5 text-xs text-slate-500">Nous le contacterons pour lui proposer de vous équiper. Ne donnez pas de nom de conseiller.</p>
      )}
    </div>
  );
}
