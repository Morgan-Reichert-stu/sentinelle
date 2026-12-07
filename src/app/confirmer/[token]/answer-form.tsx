"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { answerGuest, type GuestAnswerState } from "./actions";

/** Les deux gros boutons + une note facultative. Pensé pour un pouce, depuis un SMS. */
export function AnswerForm({ token, requesterName, needsIbanProof }: { token: string; requesterName: string; needsIbanProof: boolean }) {
  const [state, action, pending] = useActionState<GuestAnswerState, FormData>(answerGuest, {});
  const [confirming, setConfirming] = useState(false);

  if (state.done) return <Thanks verdict={state.done} requesterName={requesterName} />;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />

      {confirming && needsIbanProof && (
        <label className="block rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
          <span className="text-sm font-medium text-slate-800">Pour confirmer, tapez les 4 derniers caractères de votre IBAN</span>
          <input
            name="ibanLast4"
            inputMode="text"
            autoComplete="off"
            maxLength={4}
            required
            autoFocus
            className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center font-mono text-xl focus:border-brand-500 focus:outline-none"
            placeholder="••••"
          />
          <span className="mt-1 block text-xs text-slate-500">Vous ne savez pas ? Répondez « Ce n&apos;est pas nous », c&apos;est sans risque.</span>
        </label>
      )}

      <label className="block">
        <span className="text-sm text-slate-600">Un mot pour {requesterName} (facultatif)</span>
        <textarea name="note" maxLength={500} rows={2} className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-base focus:border-brand-500 focus:outline-none" />
      </label>

      {state.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200" role="alert">{state.error}</p>}

      <div className="grid gap-3">
        {needsIbanProof && !confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="flex h-16 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-lg font-semibold text-white active:scale-[0.98]"
          >
            <CheckCircle2 className="h-6 w-6" /> C&apos;est bien nous
          </button>
        ) : (
          <button
            name="verdict"
            value="confirmed"
            disabled={pending}
            className="flex h-16 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-lg font-semibold text-white active:scale-[0.98] disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-6 w-6 animate-spin" /> : <CheckCircle2 className="h-6 w-6" />} C&apos;est bien nous
          </button>
        )}
        <button
          name="verdict"
          value="denied"
          formNoValidate
          disabled={pending}
          className="flex h-16 w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-lg font-semibold text-white active:scale-[0.98] disabled:opacity-60"
        >
          <XCircle className="h-6 w-6" /> Ce n&apos;est pas nous
        </button>
      </div>
    </form>
  );
}

function Thanks({ verdict, requesterName }: { verdict: "confirmed" | "denied"; requesterName: string }) {
  const denied = verdict === "denied";
  return (
    <div className="space-y-5">
      <div className={`rounded-xl p-5 text-white ${denied ? "bg-red-600" : "bg-emerald-600"}`}>
        {denied ? <XCircle className="mb-2 h-8 w-8" /> : <CheckCircle2 className="mb-2 h-8 w-8" />}
        <p className="text-lg font-semibold">Merci, c&apos;est transmis.</p>
        <p className="mt-1 text-sm opacity-90">
          {denied
            ? `${requesterName} est prévenu : cette demande est une tentative de fraude, il ne paiera pas.`
            : `${requesterName} est prévenu que la demande vient bien de vous.`}
        </p>
      </div>
      <SignupCta />
    </div>
  );
}

/** Invitation douce : l'invité découvre le réseau au bon moment. */
export function SignupCta() {
  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50 p-5">
      <p className="flex items-center gap-2 font-semibold text-slate-900">
        <ShieldCheck className="h-5 w-5 text-brand-600" /> Vos clients vérifient vos mails et IBAN avec Sentinelle
      </p>
      <p className="mt-1 text-sm text-slate-600">Gratuit pour votre entreprise : votre banque, votre cabinet ou votre assureur vous inscrit, et plus personne ne pourra se faire passer pour vous.</p>
      <Link href="/signup" className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-brand-600 text-sm font-semibold text-white active:scale-[0.98]">
        Mon entreprise veut être protégée
      </Link>
    </div>
  );
}
