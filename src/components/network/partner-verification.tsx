import Link from "next/link";
import { CheckCircle2, Clock, Network, Send, UserPlus, XCircle } from "lucide-react";
import { requestPartnerVerification } from "@/app/(app)/alerts/actions";
import { verificationTargetForAlert } from "@/core/network/verification";
import { createClient } from "@/lib/supabase/server";
import { dateTime } from "@/lib/format";
import { LevelBadge } from "./level-badge";
import { VerificationWatcher } from "./verification-watcher";

/**
 * DOUBLE VÉRIFICATION ENTRE ENTREPRISES — affiché sous une analyse.
 * Selon la situation : demander confirmation, suivre la demande, voir la réponse,
 * ou inviter le tiers s'il n'est pas encore dans le réseau.
 */
export async function PartnerVerification({ alertId, returnTo }: { alertId: string; returnTo: string }) {
  const target = await verificationTargetForAlert(alertId);
  if (target.kind === "unknown") return null;

  if (target.kind === "not_member") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-dashed border-slate-300 p-3 text-sm text-slate-700">
        <Network className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
        <div className="flex-1">
          <p className="font-semibold">{target.counterpartyName} n&apos;est pas encore dans le Réseau Sentinelle</p>
          <p className="text-xs text-slate-500">Invitez-le : vous pourrez ensuite lui faire confirmer chaque demande sensible en un clic.</p>
        </div>
        <Link href={`/partenaires?id=${target.counterpartyId}&invite=1`} className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
          <UserPlus className="h-3.5 w-3.5" /> Inviter
        </Link>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: req } = await supabase
    .from("verification_requests")
    .select("id, status, created_at, responded_at, response_note")
    .eq("alert_id", alertId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!req) {
    return (
      <div className="rounded-xl bg-brand-50/70 p-3 ring-1 ring-brand-100">
        <form action={requestPartnerVerification}>
          <input type="hidden" name="alertId" value={alertId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <button className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-700">
            <Send className="h-4 w-4" /> Vérifier auprès de {target.orgName}
          </button>
        </form>
        <p className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-center text-xs text-slate-500">
          <Network className="h-3.5 w-3.5 text-brand-600" /> Membre du Réseau Sentinelle <LevelBadge level={target.level} /> · la question part vers sa page certifiée, jamais vers l&apos;expéditeur.
        </p>
      </div>
    );
  }

  if (req.status === "pending") {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-3 text-slate-800 ring-1 ring-amber-200">
        <Clock className="mt-0.5 h-5 w-5 shrink-0 animate-pulse text-brand-600" />
        <div>
          <p className="text-sm font-semibold">Demande envoyée à {target.orgName}, en attente de réponse…</p>
          <p className="text-xs text-slate-500">Envoyée le {dateTime(req.created_at)} · vous serez prévenu dès sa réponse.</p>
        </div>
        <VerificationWatcher alertId={alertId} />
      </div>
    );
  }

  const denied = req.status === "denied";
  return (
    <div className={`flex items-start gap-3 rounded-xl p-3 ${denied ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}>
      {denied ? <XCircle className="mt-0.5 h-5 w-5 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />}
      <div>
        <p className="text-sm font-semibold">
          {denied ? `${target.orgName} confirme : ce n'est pas eux. Fraude confirmée.` : `${target.orgName} confirme : la demande est authentique.`}
        </p>
        <p className="text-xs opacity-90">
          {denied ? "Les identifiants ont été signalés à la communauté et le partenaire est prévenu de l'usurpation." : "La fiche du tiers a été mise à jour : la prochaine fois, aucune alerte."}
          {req.responded_at && ` · Réponse le ${dateTime(req.responded_at)}`}
        </p>
        {req.response_note && <p className="mt-1 text-xs italic opacity-90">« {req.response_note} »</p>}
      </div>
    </div>
  );
}
