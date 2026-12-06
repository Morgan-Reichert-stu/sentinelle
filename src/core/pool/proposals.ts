import "server-only";
import { PROPOSAL_LABELS, type ProposalDraft } from "@/ai/pool/plan";
import { audit } from "@/core/audit/log";
import { can, type Permission } from "@/core/auth/permissions";
import type { Session } from "@/core/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * PROPOSITIONS DES AGENTS — la décision d'une personne.
 * Les agents conseillent, une personne valide. Deux règles tiennent ici :
 *  - un BLOCAGE (virement ou IBAN) proposé par les agents est en place dès sa création et le
 *    reste tant qu'une personne ne l'a pas levé : sans réponse avant l'échéance, il est maintenu
 *    (échec = fermé, jamais « personne n'a répondu donc le virement part ») ;
 *  - lever un blocage est l'action dangereuse : elle demande le droit de valider un paiement et
 *    une validation sur le téléphone (voir l'action serveur).
 */
const HOLD_ACTIONS = ["hold_payment", "hold_bank_account"] as const;
export const isHold = (action: string) => (HOLD_ACTIONS as readonly string[]).includes(action);

/** Statuts pour lesquels un blocage est en vigueur : seul « rejected » (levé par une personne) le retire. */
const HOLDING = ["proposed", "approved", "applied", "expired"];

export const permissionFor = (action: string): Permission => (isHold(action) ? "payment.approve" : "alerts.resolve");

/** Passe à « expired » les propositions restées sans réponse. Un blocage expiré reste en vigueur. */
async function expireOverdue(organizationId: string) {
  await createAdminClient()
    .from("agent_proposals")
    .update({ status: "expired" })
    .eq("organization_id", organizationId)
    .eq("status", "proposed")
    .lt("expires_at", new Date().toISOString());
}

export type ProposalView = {
  id: string;
  action: string;
  label: string;
  reason: string;
  status: string;
  hold: boolean;
  /** Une décision est encore attendue (un blocage expiré peut toujours être confirmé ou levé). */
  open: boolean;
  expiresAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
};

export async function proposalsForAlert(organizationId: string, alertId: string): Promise<ProposalView[]> {
  await expireOverdue(organizationId);
  const { data } = await createAdminClient()
    .from("agent_proposals")
    .select("id, action, reason, status, expires_at, decided_at, organization_members(full_name)")
    .eq("organization_id", organizationId)
    .eq("alert_id", alertId)
    .order("created_at");
  return (data ?? []).map((p) => {
    const hold = isHold(p.action);
    return {
      id: p.id,
      action: p.action,
      label: PROPOSAL_LABELS[p.action as ProposalDraft["action"]] ?? p.action,
      reason: p.reason,
      status: p.status,
      hold,
      open: p.status === "proposed" || (hold && p.status === "expired"),
      expiresAt: p.expires_at,
      decidedAt: p.decided_at,
      decidedBy: (p.organization_members as { full_name: string } | null)?.full_name ?? null,
    };
  });
}

/** Blocage en vigueur sur un virement ou un IBAN (null = rien ne le bloque). À consulter avant tout paiement. */
export async function activeHold(organizationId: string, entityType: "payments" | "bank_accounts", entityId: string) {
  const { data } = await createAdminClient()
    .from("agent_proposals")
    .select("id, action, status, reason, created_at")
    .eq("organization_id", organizationId)
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .in("action", [...HOLD_ACTIONS])
    .in("status", HOLDING)
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.[0] ?? null;
}

/**
 * Enregistre la décision. approve : la proposition est retenue (un blocage est confirmé) ;
 * refuse : elle est écartée (un blocage est levé). Une seule décision par proposition.
 */
export async function decideProposal(session: Session, proposalId: string, decision: "approve" | "refuse") {
  const db = createAdminClient();
  const org = session.organization.id;
  await expireOverdue(org);
  const { data: p } = await db.from("agent_proposals").select("id, action, status, entity_type, entity_id, alert_id").eq("organization_id", org).eq("id", proposalId).maybeSingle();
  if (!p) return { error: "Proposition introuvable." };
  const hold = isHold(p.action);
  if (!can(session.member.role, permissionFor(p.action))) return { error: "Votre rôle ne permet pas cette décision." };
  const decidable = hold ? ["proposed", "expired"] : ["proposed"];
  if (!decidable.includes(p.status)) return { error: p.status === "expired" ? "Cette proposition a expiré." : "Une décision a déjà été prise." };

  const status = decision === "refuse" ? "rejected" : hold ? "applied" : "approved";
  const { data: done } = await db
    .from("agent_proposals")
    .update({ status, decided_by: session.member.id, decided_at: new Date().toISOString() })
    .eq("organization_id", org)
    .eq("id", p.id)
    .in("status", decidable)
    .select("id");
  if (!done?.length) return { error: "Une décision a déjà été prise." };

  await audit({
    organizationId: org,
    action: decision === "refuse" ? (hold ? "agent_proposal.hold_released" : "agent_proposal.rejected") : hold ? "agent_proposal.hold_confirmed" : "agent_proposal.approved",
    actorUserId: session.userId,
    entityType: p.entity_type,
    entityId: p.entity_id,
    metadata: { proposal_id: p.id, proposal_action: p.action, alert_id: p.alert_id, previous_status: p.status },
  });
  return { ok: decision === "refuse" ? (hold ? "Blocage levé." : "Proposition écartée.") : hold ? "Blocage confirmé." : "Proposition retenue." };
}
