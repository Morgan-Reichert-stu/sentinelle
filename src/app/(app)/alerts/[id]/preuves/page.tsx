import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PROPOSAL_LABELS, type ProposalDraft } from "@/ai/pool/plan";
import { getSession } from "@/core/auth/session";
import { callbacksForAlert } from "@/core/payments/callbacks";
import { createAdminClient } from "@/lib/supabase/admin";
import { dateTime, eur } from "@/lib/format";
import { maskIban } from "@/lib/iban";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Dossier de preuves" };

const LEVELS: Record<string, string> = { low: "Faible", medium: "À vérifier", high: "Risque élevé", critical: "Risque critique" };
const STATUS: Record<string, string> = { open: "Ouverte", legit: "Classée légitime", fraud: "Fraude confirmée", dismissed: "Écartée" };
const DECISIONS: Record<string, string> = { proposed: "En attente", approved: "Retenue", applied: "Blocage confirmé", rejected: "Écartée / blocage levé", expired: "Sans réponse (blocage maintenu)" };

/**
 * DOSSIER DE PREUVES d'une alerte — à imprimer ou enregistrer en PDF pour la banque, l'assureur
 * et le dépôt de plainte. Uniquement des faits horodatés tirés de la base ; IBAN masqués.
 */
export default async function EvidencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  const org = session.organization.id;
  const db = createAdminClient();
  const { data: alert } = await db.from("alerts").select("*").eq("organization_id", org).eq("id", id).maybeSingle();
  if (!alert) notFound();

  const [{ data: inv }, { data: steps }, { data: proposals }, callbacks, { data: recipients }, { data: attack }] = await Promise.all([
    alert.investigation_id ? db.from("investigations").select("risk_score, risk_level, summary, recommendation, started_at, completed_at").eq("organization_id", org).eq("id", alert.investigation_id).maybeSingle() : Promise.resolve({ data: null }),
    alert.investigation_id ? db.from("investigation_steps").select("id, agent, label, outcome, weight, created_at").eq("organization_id", org).eq("investigation_id", alert.investigation_id).order("created_at") : Promise.resolve({ data: [] }),
    db.from("agent_proposals").select("id, action, reason, status, created_at, decided_at, organization_members(full_name)").eq("organization_id", org).eq("alert_id", id).order("created_at"),
    callbacksForAlert(org, id),
    db.from("alert_recipients").select("reason, created_at, read_at, organization_members!alert_recipients_member_id_fkey(full_name)").eq("organization_id", org).eq("alert_id", id),
    alert.attack_type_id ? db.from("attack_types").select("name_fr").eq("id", alert.attack_type_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  // Objet de l'alerte (mail, virement ou IBAN) et journal d'audit qui s'y rapporte
  let subject: [string, string][] = [];
  if (alert.entity_id && alert.entity_type === "email") {
    const { data: e } = await db.from("emails").select("from_name, from_address, reply_to, subject, received_at").eq("organization_id", org).eq("id", alert.entity_id).maybeSingle();
    if (e) subject = [["Expéditeur", `${e.from_name ?? ""} <${e.from_address}>`], ["Répondre à", e.reply_to ?? "—"], ["Objet", e.subject ?? "—"], ["Reçu le", dateTime(e.received_at)]];
  } else if (alert.entity_id && alert.entity_type === "payment") {
    const { data: p } = await db.from("payments").select("amount, iban, label, status, created_at, counterparties(name)").eq("organization_id", org).eq("id", alert.entity_id).maybeSingle();
    if (p) subject = [["Bénéficiaire", (p.counterparties as { name: string } | null)?.name ?? "—"], ["Montant", eur(p.amount)], ["IBAN", maskIban(p.iban)], ["Libellé", p.label ?? "—"], ["État du virement", p.status], ["Saisi le", dateTime(p.created_at)]];
  } else if (alert.entity_id && alert.entity_type === "bank_account") {
    const { data: b } = await db.from("bank_accounts").select("iban, verification, source, created_at, counterparties(name)").eq("organization_id", org).eq("id", alert.entity_id).maybeSingle();
    if (b) subject = [["Tiers", (b.counterparties as { name: string } | null)?.name ?? "—"], ["IBAN annoncé", maskIban(b.iban)], ["Vérification", b.verification], ["Origine", b.source], ["Enregistré le", dateTime(b.created_at)]];
  }
  const entityIds = [alert.id, alert.entity_id].filter((x): x is string => !!x);
  const { data: trail } = await db.from("audit_logs").select("id, action, actor_kind, actor_user_id, created_at").eq("organization_id", org).in("entity_id", entityIds).order("created_at");
  const actorIds = [...new Set((trail ?? []).map((t) => t.actor_user_id).filter((x): x is string => !!x))];
  const { data: actors } = actorIds.length ? await db.from("organization_members").select("user_id, full_name").eq("organization_id", org).in("user_id", actorIds) : { data: [] };
  const actorName = (t: { actor_user_id: string | null; actor_kind: string }) => (actors ?? []).find((a) => a.user_id === t.actor_user_id)?.full_name ?? (t.actor_kind === "user" ? "Utilisateur" : "Sentinelle (automatique)");

  const h2 = "mb-2 mt-7 border-b border-slate-200 pb-1 text-sm font-semibold uppercase tracking-wide text-slate-700";
  const th = "py-1.5 pr-3 text-left text-xs font-medium text-slate-500";
  const td = "py-1.5 pr-3 align-top";
  return (
    <div className="mx-auto max-w-3xl px-6 py-6 text-sm text-slate-800 print:max-w-none print:p-0" data-evidence>
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href={`/alerts/${id}`} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-slate-600 hover:bg-surface-2"><ArrowLeft className="h-4 w-4" /> Retour à l&apos;alerte</Link>
        <PrintButton />
      </div>
      <h1 className="text-xl font-semibold text-slate-900">Dossier de preuves — {alert.title}</h1>
      <p className="mt-1 text-xs text-slate-500">
        {session.organization.name} · alerte n° {alert.id} · dossier établi le {dateTime(new Date())} par {session.member.fullName}
      </p>

      <h2 className={h2}>1. Résumé</h2>
      <dl className="grid grid-cols-[11rem_1fr] gap-y-1">
        <dt className="text-slate-500">Niveau</dt><dd>{LEVELS[alert.level] ?? alert.level}{inv?.risk_score != null ? ` — score des règles ${inv.risk_score}/100` : ""}</dd>
        <dt className="text-slate-500">Type d&apos;attaque</dt><dd>{attack?.name_fr ?? "Non déterminé"}</dd>
        <dt className="text-slate-500">Alerte créée le</dt><dd>{dateTime(alert.created_at)}</dd>
        <dt className="text-slate-500">État</dt><dd>{STATUS[alert.status] ?? alert.status}{alert.resolved_at ? ` le ${dateTime(alert.resolved_at)}` : ""}</dd>
        {alert.amount_at_stake != null && (<><dt className="text-slate-500">Montant en jeu</dt><dd>{eur(alert.amount_at_stake)}</dd></>)}
      </dl>
      {inv?.summary && <p className="mt-3">{inv.summary}</p>}

      {subject.length > 0 && (<>
        <h2 className={h2}>2. Ce qui a déclenché l&apos;alerte</h2>
        <dl className="grid grid-cols-[11rem_1fr] gap-y-1">{subject.map(([k, v]) => (<div key={k} className="contents"><dt className="text-slate-500">{k}</dt><dd className="break-words">{v}</dd></div>))}</dl>
      </>)}

      <h2 className={h2}>3. Constats de l&apos;analyse</h2>
      <table className="w-full"><thead><tr><th className={th}>Heure</th><th className={th}>Agent</th><th className={th}>Constat</th><th className={th}>Poids</th></tr></thead>
        <tbody>{(steps ?? []).map((s) => (<tr key={s.id} className="border-t border-slate-100"><td className={`${td} whitespace-nowrap text-xs`}>{dateTime(s.created_at)}</td><td className={td}>{s.agent}</td><td className={td}>{s.label}</td><td className={td}>{s.weight ? `+${s.weight}` : "—"}</td></tr>))}</tbody>
      </table>
      {!steps?.length && <p className="text-slate-500">Aucun constat enregistré.</p>}

      <h2 className={h2}>4. Personnes alertées</h2>
      {recipients?.length ? (<ul className="list-disc pl-5">{recipients.map((r, i) => (<li key={i}>{(r.organization_members as { full_name: string } | null)?.full_name ?? "—"} — prévenu(e) le {dateTime(r.created_at)}{r.read_at ? `, lu le ${dateTime(r.read_at)}` : ", non lu"}</li>))}</ul>) : <p className="text-slate-500">Aucun destinataire enregistré.</p>}

      <h2 className={h2}>5. Propositions des agents et décisions</h2>
      {proposals?.length ? (
        <table className="w-full"><thead><tr><th className={th}>Proposée le</th><th className={th}>Action</th><th className={th}>Décision</th><th className={th}>Par</th></tr></thead>
          <tbody>{proposals.map((p) => (<tr key={p.id} className="border-t border-slate-100"><td className={`${td} whitespace-nowrap text-xs`}>{dateTime(p.created_at)}</td><td className={td}>{PROPOSAL_LABELS[p.action as ProposalDraft["action"]] ?? p.action}<span className="block text-xs text-slate-500">{p.reason}</span></td><td className={td}>{DECISIONS[p.status] ?? p.status}{p.decided_at ? ` le ${dateTime(p.decided_at)}` : ""}</td><td className={td}>{(p.organization_members as { full_name: string } | null)?.full_name ?? "—"}</td></tr>))}</tbody>
        </table>
      ) : <p className="text-slate-500">Aucune proposition.</p>}

      <h2 className={h2}>6. Contre-appels</h2>
      {callbacks.length ? (<ul className="list-disc pl-5">{callbacks.map((c) => (<li key={c.id}>{dateTime(c.created_at)} — {c.calledBy} a appelé {c.person_called} sur {c.number_source === "on_file" ? "le numéro déjà connu" : "un autre numéro"}{c.number_last4 ? ` (••${c.number_last4})` : ""} : {c.outcome === "confirmed" ? "demande confirmée" : c.outcome === "denied" ? "demande démentie" : "pas de réponse"}.{c.note ? ` ${c.note}` : ""}</li>))}</ul>) : <p className="text-slate-500">Aucun contre-appel consigné.</p>}

      <h2 className={h2}>7. Journal des actions</h2>
      {trail?.length ? (
        <table className="w-full"><thead><tr><th className={th}>Heure</th><th className={th}>Action</th><th className={th}>Auteur</th></tr></thead>
          <tbody>{trail.map((t) => (<tr key={t.id} className="border-t border-slate-100"><td className={`${td} whitespace-nowrap text-xs`}>{dateTime(t.created_at)}</td><td className={`${td} font-mono text-xs`}>{t.action}</td><td className={td}>{actorName(t)}</td></tr>))}</tbody>
        </table>
      ) : <p className="text-slate-500">Aucune action enregistrée.</p>}

      <p className="mt-8 border-t border-slate-200 pt-3 text-xs text-slate-500">
        Document produit par Sentinelle à partir de ses journaux horodatés. Les IBAN sont masqués ; le contenu des messages n&apos;est pas reproduit. En cas de fraude avérée : prévenez immédiatement votre banque pour tenter un rappel de fonds, puis déposez plainte en joignant ce dossier.
      </p>
    </div>
  );
}
