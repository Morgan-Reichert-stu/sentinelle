"use client";

import { useActionState } from "react";
import { reauthenticate } from "../_actions/tools";

export function ReauthForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(reauthenticate, undefined);
  return (
    <form action={action} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="code" className="block text-sm font-medium">Code à 6 chiffres</label>
      <input
        id="code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        required
        autoFocus
        aria-describedby={state?.error ? "code-error" : undefined}
        aria-invalid={state?.error ? true : undefined}
        className="mt-1 h-11 w-40 rounded-md border border-slate-300 px-3 font-mono text-lg tracking-widest focus-visible:outline-3 focus-visible:outline-[#1a56cf]/40"
      />
      {state?.error && <p id="code-error" role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-4 inline-flex min-h-11 items-center rounded-md bg-[#1a56cf] px-5 font-semibold text-white hover:bg-[#1647ad] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf] disabled:opacity-60"
      >
        {pending ? "Vérification…" : "Continuer"}
      </button>
    </form>
  );
}
