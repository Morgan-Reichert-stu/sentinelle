"use client";

import { useActionState, useState } from "react";
import { createTrap, type TrapState } from "./actions";

const field = "w-full rounded-2xl border-0 px-3 py-2.5 text-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-brand-600";

export function TrapForm({ domain, demo }: { domain: string | null; demo: boolean }) {
  const [state, action, pending] = useActionState<TrapState, FormData>(createTrap, undefined);
  const [kind, setKind] = useState<"email" | "link" | "iban">("email");
  return (
    <form action={action} data-trap-form className="space-y-3 rounded-3xl border border-slate-200 p-5">
      <p className="text-sm font-semibold text-slate-900">Poser un piège</p>
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1 text-xs font-medium">
        {(["email", "link", "iban"] as const).map((k) => (
          <label key={k} className={`cursor-pointer rounded-xl px-2 py-1.5 text-center ${kind === k ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
            {k === "email" ? "Adresse" : k === "link" ? "Lien" : "IBAN leurre"}
          </label>
        ))}
      </div>
      {kind === "email" && (
        <div>
          <label htmlFor="trap-local" className="text-xs font-medium text-slate-600">Adresse</label>
          <div className="mt-1 flex items-center gap-1 text-sm">
            <input id="trap-local" name="local" placeholder="compta-fournisseurs" className={field} />
            <span className="shrink-0 text-slate-500">@{domain ?? "votre-domaine"}</span>
          </div>
        </div>
      )}
      {kind === "iban" && <p className="text-xs text-slate-500">{demo ? "Un IBAN fictif (code banque 99999, attribué à aucune banque) est généré." : "En production : un compte dédié ou fermé fourni par votre banque."}</p>}
      <div>
        <label htmlFor="trap-label" className="text-xs font-medium text-slate-600">Où est-il posé ?</label>
        <input id="trap-label" name="label" required placeholder={kind === "email" ? "Code source du site" : kind === "link" ? "Dossier partagé « Banque »" : "Faux RIB dans le dossier compta"} className={`${field} mt-1`} />
      </div>
      <button disabled={pending} className="w-full rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50">{pending ? "Création…" : "Créer le piège"}</button>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-emerald-700">{state.ok}</p>}
    </form>
  );
}
