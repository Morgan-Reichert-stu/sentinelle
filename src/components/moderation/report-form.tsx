"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { CheckCircle2, Flag } from "lucide-react";
import { HumanFields } from "@/components/forms/human-fields";
import { reportCommunity } from "@/core/moderation/public-actions";
import { REPORT_REASONS, REASON_HINTS, REASON_LABELS } from "@/core/moderation/labels";

/**
 * Bouton discret « Signaler cette fiche » qui déplie un petit formulaire (motif + détail facultatif).
 * Détection des robots sans rien demander (HumanFields). Le signalement reste confidentiel.
 */
export function ReportForm({ slug, origin, name }: { slug: string; origin: "public_page" | "organization"; name: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(reportCommunity, undefined);
  const id = useId();

  if (state?.ok) {
    return (
      <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
        <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        {state.ok}
      </p>
    );
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-form`}
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-xs font-medium text-slate-500 underline-offset-4 hover:text-slate-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        <Flag aria-hidden className="h-3.5 w-3.5" /> Signaler cette fiche
      </button>
      {open && (
        <form
          id={`${id}-form`}
          aria-labelledby={`${id}-title`}
          className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            startTransition(() => action(fd));
          }}
        >
          <HumanFields formId="community-report" />
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="origin" value={origin} />
          <p id={`${id}-title`} className="text-sm font-semibold text-slate-900">Signaler la fiche de {name}</p>
          <p className="text-xs text-slate-600">
            L&apos;équipe Sentinelle examine chaque signalement. L&apos;entreprise ne saura jamais qui l&apos;a fait. N&apos;indiquez ni mot de passe ni coordonnées bancaires.
          </p>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-800">Motif</legend>
            <div className="space-y-1.5">
              {REPORT_REASONS.map((r) => (
                <label key={r} className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                  <input type="radio" name="reason" value={r} required className="mt-1" aria-describedby={`${id}-${r}`} />
                  <span>
                    <span className="block font-medium text-slate-800">{REASON_LABELS[r]}</span>
                    <span id={`${id}-${r}`} className="block text-xs text-slate-500">{REASON_HINTS[r]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={`${id}-details`} className="mb-1 block text-sm font-medium text-slate-800">Détail (facultatif)</label>
            <textarea id={`${id}-details`} name="details" rows={3} maxLength={2000} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-brand-600" />
          </div>
          {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={pending} className="inline-flex min-h-10 items-center rounded-full bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              {pending ? "Envoi…" : "Envoyer le signalement"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="text-sm text-slate-600 hover:underline">Annuler</button>
          </div>
        </form>
      )}
    </div>
  );
}
