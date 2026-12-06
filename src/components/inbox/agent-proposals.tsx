import { Bot, CheckCircle2, Clock, Lock, LockOpen, PhoneCall, XCircle } from "lucide-react";
import { approveProposal, recordCallback, refuseProposal } from "@/app/(app)/a-traiter/actions";
import { ActionForm } from "@/components/network/action-form";
import { can } from "@/core/auth/permissions";
import { getSession } from "@/core/auth/session";
import { callbacksForAlert } from "@/core/payments/callbacks";
import { permissionFor, proposalsForAlert, type ProposalView } from "@/core/pool/proposals";
import { dateTime } from "@/lib/format";

/**
 * Propositions des agents pour une alerte : une personne retient ou écarte chacune.
 * Un blocage est déjà en place ; sans réponse il est maintenu ; le lever passe par le téléphone.
 */
export async function AgentProposals({ alertId }: { alertId: string }) {
  const session = await getSession();
  const [proposals, callbacks] = await Promise.all([proposalsForAlert(session.organization.id, alertId), callbacksForAlert(session.organization.id, alertId)]);
  if (!proposals.length && !callbacks.length) return null;
  const field = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm";
  return (
    <section className="rounded-2xl border border-slate-200 p-5" data-agent-proposals>
      <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Bot className="h-4 w-4 text-brand-600" /> Propositions des agents
      </h3>
      <p className="mb-4 text-xs text-slate-500">Les agents conseillent, vous décidez. Rien n&apos;est exécuté sans votre accord.</p>
      <ul className="space-y-3">
        {proposals.map((p) => (
          <li key={p.id} className="rounded-xl bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">{p.label}</p>
                <p className="mt-0.5 text-xs text-slate-600">{p.reason}</p>
              </div>
              <StatusChip p={p} />
            </div>
            {p.open &&
              (can(session.member.role, permissionFor(p.action)) ? (
                <div className="mt-3 flex flex-wrap items-start gap-2">
                  <ActionForm action={approveProposal} hidden={{ proposal_id: p.id }} submit={p.hold ? "Confirmer le blocage" : "Je m'en charge"} className="space-y-2" />
                  <ActionForm
                    action={refuseProposal}
                    hidden={{ proposal_id: p.id }}
                    approval={p.hold ? "proposal.release" : undefined}
                    submit={p.hold ? "Lever le blocage" : "Écarter"}
                    className="space-y-2"
                    submitClassName="bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-100"
                  />
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-500">Seul un responsable peut décider de ce blocage.</p>
              ))}
            {p.action === "call_back" && p.status === "approved" && (
              <details className="mt-3 rounded-xl bg-white p-3 ring-1 ring-slate-200" open={!callbacks.length}>
                <summary className="cursor-pointer text-sm font-medium text-slate-900">Consigner le contre-appel</summary>
                <ActionForm action={recordCallback} hidden={{ alertId, proposalId: p.id }} submit="Enregistrer le contre-appel" className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs text-slate-600">Personne appelée<input name="personCalled" required maxLength={120} className={`mt-1 ${field}`} /></label>
                    <label className="text-xs text-slate-600">Numéro utilisé
                      <select name="numberSource" required className={`mt-1 ${field}`} defaultValue="on_file">
                        <option value="on_file">Le numéro déjà connu (fiche, ancien contrat)</option>
                        <option value="other">Un autre numéro (message, signature du mail…)</option>
                      </select>
                    </label>
                    <label className="text-xs text-slate-600">4 derniers chiffres du numéro (optionnel)<input name="numberLast4" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} className={`mt-1 ${field} font-mono`} /></label>
                    <label className="text-xs text-slate-600">Résultat
                      <select name="outcome" required className={`mt-1 ${field}`} defaultValue="confirmed">
                        <option value="confirmed">La demande est confirmée</option>
                        <option value="denied">La demande est démentie</option>
                        <option value="no_answer">Pas de réponse</option>
                      </select>
                    </label>
                  </div>
                  <input name="note" maxLength={500} placeholder="Commentaire (optionnel)" className={field} />
                </ActionForm>
              </details>
            )}
          </li>
        ))}
      </ul>
      {callbacks.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3" data-callback-log>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><PhoneCall className="h-3.5 w-3.5" /> Journal des contre-appels</p>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {callbacks.map((c) => (
              <li key={c.id}>
                <span className={c.outcome === "confirmed" && c.number_source === "on_file" ? "font-medium text-emerald-700" : c.outcome === "denied" ? "font-medium text-red-700" : "font-medium text-amber-700"}>
                  {c.outcome === "confirmed" ? "Confirmé" : c.outcome === "denied" ? "Démenti" : "Pas de réponse"}
                </span>{" "}
                · {c.person_called} · {c.number_source === "on_file" ? "numéro connu" : "autre numéro (ne vérifie rien)"}
                {c.number_last4 ? ` ••${c.number_last4}` : ""} · par {c.calledBy}, {dateTime(c.created_at)}
                {c.note ? <span className="block text-xs text-slate-500">{c.note}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function StatusChip({ p }: { p: ProposalView }) {
  const chip = "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium";
  const by = p.decidedBy ? ` par ${p.decidedBy}` : "";
  if (p.status === "rejected")
    return (
      <span className={`${chip} bg-slate-200 text-slate-700`}>
        {p.hold ? <LockOpen className="h-3 w-3" /> : <XCircle className="h-3 w-3" />} {p.hold ? "Blocage levé" : "Écartée"}
        {by}
      </span>
    );
  if (p.status === "applied" || p.status === "approved")
    return (
      <span className={`${chip} bg-emerald-50 text-emerald-700`}>
        <CheckCircle2 className="h-3 w-3" /> {p.hold ? "Blocage confirmé" : "Retenue"}
        {by}
      </span>
    );
  if (p.status === "expired")
    return (
      <span className={`${chip} ${p.hold ? "bg-red-50 text-red-700" : "bg-slate-200 text-slate-600"}`}>
        {p.hold ? <Lock className="h-3 w-3" /> : <Clock className="h-3 w-3" />} {p.hold ? "Blocage maintenu : personne n'a répondu" : "Expirée"}
      </span>
    );
  return (
    <span className={`${chip} bg-amber-50 text-amber-800`}>
      {p.hold ? <Lock className="h-3 w-3" /> : <Clock className="h-3 w-3" />} {p.hold ? "Blocage en place" : "En attente"} · réponse avant {new Date(p.expiresAt).toLocaleString("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}
    </span>
  );
}
