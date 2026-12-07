"use client";

import { useActionState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui";
import { decideDispute, type ReviewState } from "./actions";

const TEXTAREA =
  "w-full min-w-0 rounded-md border border-input bg-white px-3 py-2 text-base outline-none transition-colors placeholder:text-slate-500 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-red-400 md:text-sm";

export function ReviewForm({ token, status }: { token: string; status: "open" | "in_review" }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(decideDispute, undefined);
  if (state?.ok) {
    return (
      <p role="status" className="mt-4 flex items-start gap-2 rounded-lg bg-emerald-50 p-3 font-medium text-emerald-900">
        <CheckCircle2 aria-hidden className="mt-0.5 h-5 w-5 shrink-0" /> {state.ok}
      </p>
    );
  }
  const noteError = state?.field === "note";
  return (
    <form action={action} className="mt-4 space-y-4" noValidate>
      <input type="hidden" name="t" value={token} />
      <fieldset className="space-y-2">
        <legend className="mb-1 font-medium text-slate-900">Décision</legend>
        {status === "open" && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
            <input type="radio" name="decision" value="in_review" defaultChecked className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
            <span><span className="font-medium text-slate-900">Mettre en examen.</span> L&apos;inscription est suspendue : elle n&apos;alerte plus jusqu&apos;à la décision.</span>
          </label>
        )}
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
          <input type="radio" name="decision" value="accepted" defaultChecked={status === "in_review"} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
          <span><span className="font-medium text-slate-900">Retirer l&apos;inscription.</span> La contestation est fondée.</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
          <input type="radio" name="decision" value="rejected" className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
          <span><span className="font-medium text-slate-900">Maintenir l&apos;inscription.</span> Le motif est obligatoire.</span>
        </label>
      </fieldset>
      <div className="space-y-1.5">
        <label htmlFor="note" className="font-medium text-slate-900">Motif envoyé au demandeur</label>
        <p id="note-hint" className="text-sm text-slate-600">Obligatoire pour retirer ou maintenir. Factuel, sans nommer qui a signalé.</p>
        <textarea id="note" name="note" rows={4} maxLength={2000} className={TEXTAREA} aria-invalid={noteError || undefined} aria-describedby="note-hint" />
      </div>
      {state?.error && (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-red-700"><AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />{state.error}</p>
      )}
      <Button type="submit" disabled={pending} className="h-11">{pending ? "Enregistrement…" : "Enregistrer la décision"}</Button>
    </form>
  );
}
