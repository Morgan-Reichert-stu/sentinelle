"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { confirmDomain, type ConfirmState } from "./actions";

export function ConfirmDomainForm({ token, domain }: { token: string; domain: string }) {
  const [state, action, pending] = useActionState<ConfirmState, FormData>(confirmDomain, undefined);
  if (state?.ok) {
    return (
      <p role="status" className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 font-medium text-emerald-900">
        <CheckCircle2 aria-hidden className="h-5 w-5" /> {state.ok}
      </p>
    );
  }
  return (
    <form action={action} className="mt-6">
      <input type="hidden" name="token" value={token} />
      {state?.error && <p role="alert" className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}
      <button disabled={pending} className="inline-flex h-12 items-center rounded-xl bg-brand-700 px-6 font-semibold text-white hover:bg-brand-800 disabled:opacity-60">
        {pending ? "Confirmation…" : `Confirmer : ${domain} est bien à cette entreprise`}
      </button>
    </form>
  );
}
