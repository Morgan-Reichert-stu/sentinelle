import "server-only";
import { audit } from "@/core/audit/log";
import { can } from "@/core/auth/permissions";
import type { Session } from "@/core/auth/session";
import { activeHold } from "@/core/pool/proposals";
import { createAdminClient } from "@/lib/supabase/admin";
import { paymentBlockers, type PaymentFacts } from "./rules";

/**
 * VALIDATION D'UN VIREMENT par une deuxième personne. Rien ne part sans elle, et elle est
 * refusée tant qu'un seul garde-fou tient (voir rules.ts). Échec = fermé.
 */
export async function paymentFacts(session: Session, paymentId: string): Promise<PaymentFacts | null> {
  const db = createAdminClient();
  const org = session.organization.id;
  const { data: p } = await db.from("payments").select("id, amount, status, requested_by, bank_account_id").eq("organization_id", org).eq("id", paymentId).maybeSingle();
  if (!p) return null;
  const [{ data: account }, { count: openAlerts }, holdOnPayment, holdOnAccount] = await Promise.all([
    p.bank_account_id ? db.from("bank_accounts").select("created_at, verification").eq("organization_id", org).eq("id", p.bank_account_id).maybeSingle() : Promise.resolve({ data: null }),
    db.from("alerts").select("id", { count: "exact", head: true }).eq("organization_id", org).eq("entity_type", "payment").eq("entity_id", p.id).eq("status", "open"),
    activeHold(org, "payments", p.id),
    p.bank_account_id ? activeHold(org, "bank_accounts", p.bank_account_id) : Promise.resolve(null),
  ]);
  return {
    status: p.status,
    amount: Number(p.amount),
    requestedBy: p.requested_by,
    approver: { memberId: session.member.id, role: session.member.role, approvalLimit: session.member.approvalLimit, canApprove: can(session.member.role, "payment.approve") },
    account: account ? { createdAt: account.created_at, verification: account.verification } : null,
    openAlerts: openAlerts ?? 0,
    held: !!holdOnPayment || !!holdOnAccount,
    now: new Date().toISOString(),
  };
}

export async function approvePayment(session: Session, paymentId: string) {
  const facts = await paymentFacts(session, paymentId);
  if (!facts) return { error: "Virement introuvable." };
  const blockers = paymentBlockers(facts);
  if (blockers.length) {
    await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "payment.approval_refused", entityType: "payment", entityId: paymentId, metadata: { blockers: blockers.map((b) => b.code) } });
    return { error: blockers.map((b) => b.message).join(" ") };
  }
  const { data: done } = await createAdminClient()
    .from("payments")
    .update({ status: "approved", approved_by: session.member.id })
    .eq("organization_id", session.organization.id)
    .eq("id", paymentId)
    .eq("status", "pending_approval")
    .select("id");
  if (!done?.length) return { error: "Ce virement a déjà été traité." };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "payment.approved", entityType: "payment", entityId: paymentId, metadata: { amount: facts.amount, second_person: true } });
  return { ok: "Virement validé par une deuxième personne." };
}
