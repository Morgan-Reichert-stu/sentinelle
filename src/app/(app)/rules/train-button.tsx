"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { runTraining, type RuleState } from "./actions";

export function TrainButton() {
  const [state, action, pending] = useActionState<RuleState, FormData>(runTraining, undefined);
  return (
    <form action={action} className="flex flex-col items-end gap-1.5">
      <button disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 disabled:opacity-60">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} {pending ? "Entraînement…" : "Entraîner sur nos données"}
      </button>
      {state?.ok && <p className="text-xs text-emerald-700">{state.ok}</p>}
      {state?.error && <p className="text-xs text-red-700">{state.error}</p>}
    </form>
  );
}
