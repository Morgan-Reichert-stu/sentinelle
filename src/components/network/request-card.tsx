import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { respondToVerification } from "@/app/(app)/reseau/actions";
import type { Tables } from "@/lib/supabase/database.types";
import { dateTime, smartTime } from "@/lib/format";
import { Avatar } from "@/components/ui";
import { ActionForm } from "./action-form";

/**
 * Une demande de confirmation reçue d'un client, avec les deux réponses.
 * Contexte volontairement minimal (jamais le mail complet ni l'IBAN).
 */
export function RequestCard({ r, requesterName, canRespond }: { r: Tables<"verification_requests">; requesterName: string; canRespond: boolean }) {
  const ctx = (r.context ?? {}) as Record<string, string>;
  return (
    <article className="rounded-3xl border-2 border-amber-200 bg-amber-50/40 p-5">
      <div className="flex items-center gap-3">
        <Avatar name={requesterName} />
        <div className="flex-1">
          <p className="text-sm font-semibold">{requesterName} vous demande une confirmation</p>
          <p className="flex items-center gap-1 text-xs text-slate-500"><Clock className="h-3 w-3" /> {smartTime(r.created_at)} · expire le {dateTime(r.expires_at)}</p>
        </div>
      </div>
      <p className="mt-4 text-lg font-medium text-slate-900">{r.question}</p>
      <dl className="mt-3 grid gap-2 rounded-2xl bg-white p-4 text-sm sm:grid-cols-2">
        {ctx.from && <Item k="Expéditeur du message">{ctx.from}</Item>}
        {ctx.subject && <Item k="Objet">{ctx.subject}</Item>}
        {ctx.received_at && <Item k="Reçu le">{dateTime(ctx.received_at)}</Item>}
        {ctx.amount && <Item k="Montant">{ctx.amount}</Item>}
        {ctx.iban_country && <Item k="Compte bancaire indiqué">Banque en {ctx.iban_country}{ctx.bank ? ` (${ctx.bank})` : ""}</Item>}
      </dl>

      {canRespond ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-4 ring-1 ring-red-200">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-red-700"><XCircle className="h-4 w-4" /> Ce n&apos;est pas nous</p>
            <ActionForm action={respondToVerification} submit="Démentir et signaler" submitClassName="bg-red-600 hover:bg-red-700" hidden={{ requestId: r.id, verdict: "denied" }}>
              <input name="note" maxLength={500} placeholder="Commentaire (optionnel)" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
            </ActionForm>
          </div>
          <div className="rounded-2xl bg-white p-4 ring-1 ring-emerald-200">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> C&apos;est bien nous</p>
            <ActionForm action={respondToVerification} submit="Confirmer" submitClassName="bg-emerald-600 hover:bg-emerald-700" hidden={{ requestId: r.id, verdict: "confirmed" }} approval="verification.confirm">
              {ctx.iban_last4 && (
                <label className="block text-xs text-slate-600">
                  Par sécurité, saisissez les 4 derniers caractères de VOTRE nouvel IBAN :
                  <input name="ibanLast4" required maxLength={4} className="mt-1 w-28 rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm uppercase tracking-widest" />
                </label>
              )}
            </ActionForm>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">Seuls les administrateurs, responsables et comptables peuvent répondre.</p>
      )}
    </article>
  );
}

function Item({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{k}</dt>
      <dd className="break-words font-medium text-slate-800">{children}</dd>
    </div>
  );
}
