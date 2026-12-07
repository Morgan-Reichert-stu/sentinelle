"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { ActionResult } from "@/lib/action-state";

type Beneficiary = { id: string; label: string };

/** Formulaire « Nouveau virement » : l'erreur éventuelle s'affiche sous le formulaire. */
export function TransferForm({
  action,
  beneficiaries,
}: {
  action: (state: ActionResult, form: FormData) => Promise<ActionResult>;
  beneficiaries: Beneficiary[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="mb-6 rounded-2xl border border-brand-200 bg-brand-50/40 p-5">
      <div className="grid gap-4 md:grid-cols-[2fr_1fr_1.5fr_auto] md:items-end">
        <label className="text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">Bénéficiaire et IBAN</span>
          <select name="bankAccountId" required className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
            {beneficiaries.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">Montant (€)</span>
          <input name="amount" type="number" min="1" step="0.01" required defaultValue="14950" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block font-medium text-slate-700">Libellé</span>
          <input name="label" maxLength={140} defaultValue="Règlement factures en attente" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
        </label>
        <div className="flex gap-2">
          <Link href="/demo/banque?tab=payments" className="rounded-full px-4 py-2.5 text-sm text-slate-600 ring-1 ring-slate-300 hover:bg-white">
            Annuler
          </Link>
          <button disabled={pending} className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
            {pending ? "Un instant…" : "Préparer le virement"}
          </button>
        </div>
      </div>
      {state?.error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
