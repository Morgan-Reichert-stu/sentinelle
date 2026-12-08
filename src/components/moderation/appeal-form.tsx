"use client";

import { startTransition, useActionState, useId } from "react";
import { CheckCircle2 } from "lucide-react";
import { submitAppeal } from "@/core/moderation/public-actions";

/** Formulaire « Faire appel de cette décision » (une seule demande en attente à la fois, vérifié par le serveur). */
export function AppealForm() {
  const [state, action, pending] = useActionState(submitAppeal, undefined);
  const id = useId();
  if (state?.ok) {
    return (
      <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-left text-sm text-emerald-900 ring-1 ring-emerald-200">
        <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        {state.ok}
      </p>
    );
  }
  return (
    <form
      className="space-y-3 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <div>
        <label htmlFor={`${id}-msg`} className="mb-1 block text-sm font-medium text-slate-800">Vos explications</label>
        <p id={`${id}-hint`} className="mb-1.5 text-xs text-slate-500">
          Dites pourquoi la décision vous semble injustifiée et ce qui a changé. Elle sera examinée par une autre personne que celle qui l&apos;a prise.
        </p>
        <textarea
          id={`${id}-msg`}
          name="message"
          required
          minLength={10}
          maxLength={4000}
          rows={5}
          aria-describedby={`${id}-hint`}
          aria-invalid={state?.error ? true : undefined}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[#1a56cf]"
        />
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-lg bg-[#1a56cf] px-5 font-semibold text-white hover:bg-[#1647ad] disabled:opacity-60 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1a56cf]"
      >
        {pending ? "Envoi…" : "Faire appel de cette décision"}
      </button>
    </form>
  );
}
