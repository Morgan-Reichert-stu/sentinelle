"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Button, FormError } from "@/components/ui";
import { HumanFields } from "@/components/forms/human-fields";
import { activateWithLink, reportInvitationError, type QuickState } from "./actions";
import { ActivateForm } from "./activate-form";

/**
 * Geste 2 : « C'est bien vous ? » — un bouton, l'accord écrit juste au-dessus.
 * Si un compte protégé existe déjà pour cette adresse, on bascule sur la connexion par code (aucun contournement).
 */
export function QuickActivate({ token, partnerName, emailMasked }: { token: string; partnerName: string; emailMasked: string }) {
  const [state, action, pending] = useActionState<QuickState, FormData>(activateWithLink, undefined);
  const [report, sendReport, reporting] = useActionState(reportInvitationError, undefined);
  const [showReport, setShowReport] = useState(false);

  if (state?.needCode) {
    return (
      <div className="space-y-3">
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Un compte Sentinelle existe déjà pour cette adresse. Pour votre sécurité, confirmez avec le code reçu par mail.
        </p>
        <ActivateForm token={token} emailMasked={emailMasked} partnerName={partnerName} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <form action={action} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <input type="hidden" name="token" value={token} />
        <HumanFields formId="client-code" />
        <label className="flex items-start gap-3 text-sm leading-relaxed text-slate-700">
          <input type="checkbox" name="consent" required defaultChecked={false} className="mt-1 h-5 w-5 shrink-0 accent-brand-600" />
          <span>
            J&apos;accepte les <Link href="/conditions" target="_blank" className="text-brand-700 underline underline-offset-2">conditions d&apos;utilisation</Link> et
            que {partnerName} voie le niveau de protection de mon entreprise. Jamais nos mails, nos IBAN ni nos montants ; je peux retirer cet accès à tout moment.
          </span>
        </label>
        {state?.error && <div className="mt-3"><FormError message={state.error} /></div>}
        <Button type="submit" disabled={pending} className="mt-5 h-12 w-full text-base sm:w-auto sm:px-8">
          <ShieldCheck aria-hidden className="h-5 w-5" /> {pending ? "Activation…" : "Oui, c'est nous : activer la protection"}
        </Button>
      </form>

      {!showReport ? (
        <button type="button" onClick={() => setShowReport(true)} className="text-sm text-slate-600 underline underline-offset-4 hover:text-slate-900">
          Une information est fausse&nbsp;? Prévenir {partnerName}
        </button>
      ) : report?.done ? (
        <p role="status" className="text-sm text-emerald-800">Merci : {partnerName} est prévenu et corrigera votre inscription. Rien n&apos;a été activé.</p>
      ) : (
        <form action={sendReport} className="space-y-2 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
          <input type="hidden" name="token" value={token} />
          <label htmlFor="what" className="block text-sm font-medium text-slate-700">Qu&apos;est-ce qui est faux&nbsp;?</label>
          <textarea id="what" name="what" required maxLength={500} rows={2} className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm" />
          {report?.error && <p role="alert" className="text-xs text-red-700">{report.error}</p>}
          <Button type="submit" variant="secondary" disabled={reporting}>{reporting ? "Envoi…" : `Prévenir ${partnerName}`}</Button>
        </form>
      )}
    </div>
  );
}
