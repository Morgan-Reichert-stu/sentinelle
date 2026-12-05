"use client";

import { useActionState, useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { useApprovalGate } from "@/components/approval/use-approval-gate";
import { createApiKey } from "./actions";

export function KeyForm() {
  const [state, action, pending] = useActionState(createApiKey, undefined);
  const [copied, setCopied] = useState(false);
  const { formRef: gateRef, onSubmit: gateSubmit, input: gateInput, asking } = useApprovalGate("api_key.create");
  return (
    <div className="space-y-3">
      <form ref={gateRef} action={action} onSubmit={gateSubmit} className="flex flex-wrap gap-2">
        {gateInput}
        <input name="name" required maxLength={80} placeholder="Nom de la clé (ex. CRM commercial)" className="min-w-60 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
        <button disabled={pending || asking} className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
          <KeyRound className="h-4 w-4" /> {pending ? "Création…" : asking ? "Validation…" : "Créer une clé"}
        </button>
      </form>
      {state?.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.key && (
        <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <p className="text-sm font-medium text-amber-900">{state.ok}</p>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 truncate rounded-lg bg-white px-3 py-2 font-mono text-xs ring-1 ring-amber-200">{state.key}</code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(state.key!);
                setCopied(true);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-2 text-xs font-medium ring-1 ring-amber-200 hover:bg-amber-100"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copiée" : "Copier"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
