"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, BadgeCheck, Loader2 } from "lucide-react";
import { Autocomplete } from "@/components/forms/autocomplete";
import { cn } from "@/components/ui";
import { checkCompany, type CompanyCheck } from "./actions";

type Suggestion = { siren: string; name: string; city: string };
export const FIELD =
  "h-10 w-full min-w-0 rounded-md border border-input bg-white px-3 py-1 text-base outline-none transition-colors placeholder:text-slate-500 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-red-400 md:text-sm";

/**
 * Entreprise retrouvée au registre : nom ou SIREN, suggestions du registre national des entreprises,
 * puis vérification côté serveur (SIREN valide, entreprise active, pas déjà sur Sentinelle).
 * Le formulaire reçoit le SIREN dans un champ caché « siren ».
 */
export function CompanyField({ label, error }: { label: string; error?: string }) {
  const [value, setValue] = useState("");
  const [check, setCheck] = useState<CompanyCheck | null>(null);
  const [pending, start] = useTransition();
  const verify = (siren: string) => start(async () => setCheck(await checkCompany(siren)));
  const digits = value.replace(/\s/g, "");
  const msg = check?.status === "invalid" ? check.error : check?.status === "taken" ? `${check.name} a déjà un espace Sentinelle : demandez à son administrateur de vous inviter.` : error;

  return (
    <div>
      <label htmlFor="company" className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <Autocomplete<Suggestion>
        source="company"
        value={value}
        onChange={(v) => {
          setValue(v);
          setCheck(null);
          // SIREN tapé en entier : vérifié tout de suite au registre
          const d = v.replace(/\s/g, "");
          if (/^\d{9}$/.test(d)) verify(d);
        }}
        onPick={(c) => { setValue(c.siren); verify(c.siren); }}
        itemKey={(c) => c.siren}
        render={(c) => (
          <span className="block">
            <span className="block font-medium text-slate-900">{c.name}</span>
            <span className="block truncate text-xs text-slate-500">SIREN {c.siren.replace(/(\d{3})(?=\d)/g, "$1 ")}{c.city ? ` · ${c.city}` : ""}</span>
          </span>
        )}
        footer="Registre national des entreprises (recherche-entreprises.api.gouv.fr)"
        inputProps={{
          id: "company",
          placeholder: "Nom de l'entreprise ou SIREN",
          autoComplete: "off",
          "aria-invalid": !!msg || undefined,
          "aria-describedby": "company-msg",
          className: FIELD,
        }}
      />
      <input type="hidden" name="siren" value={check?.status === "found" ? check.siren : digits} />
      {pending ? (
        <p id="company-msg" className="mt-1.5 flex items-center gap-1 text-xs text-slate-500"><Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" /> Vérification au registre…</p>
      ) : check?.status === "found" ? (
        <p id="company-msg" className="mt-1.5 flex items-start gap-1 text-xs text-emerald-800">
          <BadgeCheck aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />
          <span><span className="font-semibold">{check.name}</span> · SIREN {check.siren.replace(/(\d{3})(?=\d)/g, "$1 ")}{check.address ? ` · ${check.address}` : ""}</span>
        </p>
      ) : (
        <p id="company-msg" role={msg ? "alert" : undefined} className={cn("mt-1.5 flex items-start gap-1 text-xs", msg ? "text-red-700" : "text-slate-500")}>
          {msg && <AlertTriangle aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />}
          {msg ?? "Tapez son nom ou son SIREN (9 chiffres), puis choisissez-la dans la liste."}
        </p>
      )}
    </div>
  );
}
