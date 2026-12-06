import "server-only";
import { audit } from "@/core/audit/log";
import type { Session } from "@/core/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * JOURNAL DES CONTRE-APPELS — qui a appelé, sur quel numéro, avec quel résultat.
 * Seul un appel passé au numéro DÉJÀ CONNU peut vérifier un IBAN ; un démenti le marque
 * « à ne pas payer », quel que soit le numéro. Le journal ne se modifie pas.
 */
export type CallbackInput = { alertId: string; proposalId?: string | null; personCalled: string; numberSource: "on_file" | "other"; numberLast4?: string | null; outcome: "confirmed" | "denied" | "no_answer"; note?: string | null };

/** IBAN concerné par l'alerte : celui du virement, ou l'IBAN lui-même. */
async function accountOfAlert(organizationId: string, alert: { entity_type: string; entity_id: string | null }) {
  if (!alert.entity_id) return null;
  if (alert.entity_type === "bank_account") return alert.entity_id;
  if (alert.entity_type !== "payment") return null;
  const { data } = await createAdminClient().from("payments").select("bank_account_id").eq("organization_id", organizationId).eq("id", alert.entity_id).maybeSingle();
  return data?.bank_account_id ?? null;
}

export async function logCallback(session: Session, input: CallbackInput) {
  const db = createAdminClient();
  const org = session.organization.id;
  const { data: alert } = await db.from("alerts").select("id, entity_type, entity_id").eq("organization_id", org).eq("id", input.alertId).maybeSingle();
  if (!alert) return { error: "Alerte introuvable." };
  const bankAccountId = await accountOfAlert(org, alert);

  const { data: row, error } = await db
    .from("callback_logs")
    .insert({
      organization_id: org,
      alert_id: alert.id,
      proposal_id: input.proposalId ?? null,
      bank_account_id: bankAccountId,
      person_called: input.personCalled.trim().slice(0, 120),
      number_source: input.numberSource,
      number_last4: input.numberLast4 || null,
      outcome: input.outcome,
      note: input.note?.trim().slice(0, 500) || null,
      called_by: session.member.id,
    })
    .select("id")
    .single();
  if (error || !row) return { error: "Enregistrement du contre-appel impossible." };

  // Effet sur l'IBAN : vérifié seulement par un appel au numéro connu ; démenti dans tous les cas.
  let verification: "callback_ok" | "callback_failed" | null = null;
  if (bankAccountId && input.outcome === "denied") verification = "callback_failed";
  if (bankAccountId && input.outcome === "confirmed" && input.numberSource === "on_file") verification = "callback_ok";
  if (verification) await db.from("bank_accounts").update({ verification, verified_at: new Date().toISOString() }).eq("organization_id", org).eq("id", bankAccountId!);

  await audit({ organizationId: org, actorUserId: session.userId, action: "callback.logged", entityType: "alert", entityId: alert.id, metadata: { callback_id: row.id, outcome: input.outcome, number_source: input.numberSource, bank_account_verification: verification } });
  if (input.outcome === "denied") return { ok: "Contre-appel enregistré : la demande est démentie. Ne payez pas, et classez l'alerte en fraude." };
  if (input.outcome === "no_answer") return { ok: "Contre-appel enregistré : pas de réponse. Rien n'est vérifié, réessayez." };
  return { ok: input.numberSource === "on_file" ? "Contre-appel enregistré : confirmé au numéro connu." : "Contre-appel enregistré, mais un numéro qui n'était pas déjà connu ne vérifie rien." };
}

export async function callbacksForAlert(organizationId: string, alertId: string) {
  const { data } = await createAdminClient()
    .from("callback_logs")
    .select("id, person_called, number_source, number_last4, outcome, note, created_at, organization_members(full_name)")
    .eq("organization_id", organizationId)
    .eq("alert_id", alertId)
    .order("created_at");
  return (data ?? []).map((c) => ({ ...c, calledBy: (c.organization_members as { full_name: string } | null)?.full_name ?? "—" }));
}
