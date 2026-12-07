"use client";

import { useState } from "react";
import { Autocomplete } from "@/components/forms/autocomplete";

type Suggestion = { siren: string; name: string; city: string };

/** SIREN du client, avec les suggestions du registre national des entreprises (nom ou numéro). */
export function ClientSiren({ className }: { className?: string }) {
  const [value, setValue] = useState("");
  const [picked, setPicked] = useState<Suggestion | null>(null);
  return (
    <div>
      <label htmlFor="client-siren" className="mb-1 block text-sm font-medium text-slate-700">Entreprise cliente (nom ou SIREN)</label>
      <Autocomplete<Suggestion>
        source="company"
        value={value}
        onChange={(v) => { setValue(v); setPicked(null); }}
        onPick={(c) => { setValue(c.siren); setPicked(c); }}
        itemKey={(c) => c.siren}
        render={(c) => (
          <span className="block">
            <span className="block font-medium text-slate-900">{c.name}</span>
            <span className="block truncate text-xs text-slate-500">SIREN {c.siren.replace(/(\d{3})(?=\d)/g, "$1 ")}{c.city ? ` · ${c.city}` : ""}</span>
          </span>
        )}
        footer="Registre national des entreprises"
        inputProps={{ id: "client-siren", name: "siren", required: true, autoComplete: "off", placeholder: "Nom ou 123 456 789", className: `${className ?? ""} font-mono`, "aria-describedby": "client-siren-msg" }}
      />
      <p id="client-siren-msg" className="mt-1 text-xs text-slate-500">{picked ? `${picked.name}${picked.city ? `, ${picked.city}` : ""}` : "Le nom officiel est repris du registre."}</p>
    </div>
  );
}
