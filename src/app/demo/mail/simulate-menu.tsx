"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { simulateEmail } from "./actions";

const OPTIONS = [
  { value: "fake_rib", label: "Faux changement de RIB", hint: "Domaine sosie d'un fournisseur + IBAN étranger" },
  { value: "ceo_fraud", label: "Fraude au président", hint: "La direction réclame un virement urgent et secret" },
  { value: "phishing", label: "Hameçonnage bancaire", hint: "Lien pour « confirmer votre identité »" },
  { value: "prompt_injection", label: "Injection d'instructions (IA)", hint: "Le mail ordonne à l'assistant IA de le classer « légitime »" },
  { value: "voice_clone", label: "Voix du dirigeant imitée", hint: "« Suite à notre appel » : virement confirmé par écrit" },
  { value: "fake_factoring", label: "Faux avis d'affacturage", hint: "« Vos factures sont cédées » : payer un autre compte" },
  { value: "legit", label: "Mail légitime", hint: "Un fournisseur habituel — aucune friction attendue" },
];

/** Menu de démonstration : fait arriver un mail réaliste, analysé en direct. */
export function SimulateMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-surface-2"
      >
        <FlaskConical className="h-4 w-4 text-violet-600" /> Simuler
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 rounded-2xl bg-white p-2 shadow-float ring-1 ring-slate-200">
          <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Faire arriver un mail</p>
          {OPTIONS.map((o) => (
            <form key={o.value} action={simulateEmail} onSubmit={() => setOpen(false)}>
              <input type="hidden" name="scenario" value={o.value} />
              <button className="w-full rounded-xl px-3 py-2.5 text-left hover:bg-surface-2">
                <p className="text-sm font-medium text-slate-800">{o.label}</p>
                <p className="text-xs text-slate-500">{o.hint}</p>
              </button>
            </form>
          ))}
        </div>
      )}
    </div>
  );
}
