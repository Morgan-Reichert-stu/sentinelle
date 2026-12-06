import Link from "next/link";
import { CheckCircle2, Clock, Mail, MessageSquare, Network, Send, UserPlus, XCircle } from "lucide-react";
import { requestPartnerVerification } from "@/app/(app)/alerts/actions";
import { verificationTargetForAlert } from "@/core/network/verification";
import { demoGuestLink, type GuestChannel } from "@/core/network/guest-verification";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { dateTime } from "@/lib/format";
import { LevelBadge } from "./level-badge";
import { VerificationWatcher } from "./verification-watcher";

/**
 * DOUBLE VÉRIFICATION ENTRE ENTREPRISES — affiché sous une analyse.
 * Selon la situation : demander confirmation, suivre la demande, voir la réponse,
 * ou inviter le tiers s'il n'est pas encore dans le réseau. Hors réseau, si l'on
 * connaît un contact de confiance, il répond sans compte via un lien à usage unique.
 */
export async function PartnerVerification({ alertId, returnTo }: { alertId: string; returnTo: string }) {
  const target = await verificationTargetForAlert(alertId);
  if (target.kind === "unknown") return null;

  const supabase = await createClient();
  const { data: req } = await supabase
    .from("verification_requests")
    .select("id, status, created_at, responded_at, response_note, guest_channel")
    .eq("alert_id", alertId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (target.kind === "not_member") {
    // Pas de contact de confiance : seule l'invitation est possible.
    if (!target.guest && !req) {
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
    // Contact de confiance : confirmation sans compte, par lien à usage unique.
    if (!req && target.guest) {
      const [main, other] = target.guest.channels;
      const label = (c: GuestChannel) => (c === "sms" ? "par SMS" : "par mail");
      return (
        <div className="rounded-xl bg-brand-50/70 p-3 ring-1 ring-brand-100">
          <form action={requestPartnerVerification}>
            <input type="hidden" name="alertId" value={alertId} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <button name="channel" value={main.channel} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-700">
              {main.channel === "sms" ? <MessageSquare className="h-4 w-4 shrink-0" /> : <Mail className="h-4 w-4 shrink-0" />}
              <span className="truncate">Demander confirmation à {target.guest.contactName} ({target.counterpartyName}) {label(main.channel)}</span>
            </button>
            {other && (
              <button name="channel" value={other.channel} className="mt-1.5 w-full text-center text-xs font-medium text-brand-700 hover:underline">
                ou {label(other.channel)} ({other.masked})
              </button>
            )}
          </form>
          <p className="mt-2 text-center text-xs text-slate-500">
            {target.counterpartyName} n&apos;est pas dans le réseau : {target.guest.contactName} (contact de confiance, {main.masked}) reçoit un lien valable 48 h et répond sans créer de compte.
          </p>
        </div>
      );
    }
  }

  const partnerName = target.kind === "member" ? target.orgName : `${target.guest?.contactName ?? "Votre contact"} (${target.counterpartyName})`;

  if (!req && target.kind === "member") {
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

  if (!req) return null;

  if (req.status === "pending") {
    const link = target.kind === "not_member" && env.DEMO_MODE ? await demoGuestLink(req.id) : null;
    return (
      <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-3 text-slate-800 ring-1 ring-amber-200">
        <Clock className="mt-0.5 h-5 w-5 shrink-0 animate-pulse text-brand-600" />
        <div>
          <p className="text-sm font-semibold">Demande envoyée à {partnerName}, en attente de réponse…</p>
          <p className="text-xs text-slate-500">
            Envoyée le {dateTime(req.created_at)}
            {req.guest_channel && ` ${req.guest_channel === "sms" ? "par SMS" : "par mail"} · lien valable 48 h`} · vous serez prévenu dès sa réponse.
          </p>
          {link && (
            <p className="mt-1.5 text-xs text-slate-600">
              Lien envoyé à {link.to} <span className="text-slate-400">(simulé en démo)</span> —{" "}
              <Link href={`/confirmer/${link.token}`} target="_blank" className="font-semibold text-brand-700 underline">
                ouvrir
              </Link>
            </p>
          )}
        </div>
        <VerificationWatcher alertId={alertId} />
      </div>
    );
  }

  const denied = req.status === "denied";
  if (req.status === "expired") {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
        <p>La demande à {partnerName} a expiré sans réponse. Appelez votre contact au numéro enregistré.</p>
      </div>
    );
  }
  const guest = target.kind === "not_member";
  return (
    <div className="space-y-2">
      <div className={`flex items-start gap-3 rounded-xl p-3 ${denied ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}>
        {denied ? <XCircle className="mt-0.5 h-5 w-5 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />}
        <div>
          <p className="text-sm font-semibold">
            {denied ? `${partnerName} confirme : ce n'est pas eux. Fraude confirmée.` : `${partnerName} confirme : la demande est authentique.`}
          </p>
          <p className="text-xs opacity-90">
            {denied
              ? guest
                ? "Les identifiants ont été signalés à la communauté."
                : "Les identifiants ont été signalés à la communauté et le partenaire est prévenu de l'usurpation."
              : "La fiche du tiers a été mise à jour : la prochaine fois, aucune alerte."}
            {req.responded_at && ` · Réponse le ${dateTime(req.responded_at)}`}
          </p>
          {req.response_note && <p className="mt-1 text-xs italic opacity-90">« {req.response_note} »</p>}
        </div>
      </div>
      {/* Chaque fraude recrute le réseau : le tiers n'est pas membre ? on propose de l'inviter. */}
      {target.kind === "not_member" && <InviteToNetwork counterpartyId={target.counterpartyId} name={target.counterpartyName} />}
    </div>
  );
}

/** Après une réponse : inviter le tiers pour que la suite soit automatique. */
function InviteToNetwork({ counterpartyId, name }: { counterpartyId: string; name: string }) {
  return (
    <Link
      href={`/partenaires?id=${counterpartyId}&invite=1`}
      className="flex items-start gap-3 rounded-xl border border-brand-200 bg-white p-3 text-sm text-slate-700 transition hover:bg-brand-50"
    >
      <UserPlus className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
      <span>
        <span className="font-semibold text-brand-700">Inviter {name} au réseau Sentinelle</span>
        <span className="block text-xs text-slate-500">La prochaine fois, ses mails et IBAN seront vérifiés automatiquement.</span>
      </span>
    </Link>
  );
}
