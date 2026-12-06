"use server";

import { consumeApproval } from "@/core/auth/approvals";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  alertId: z.uuid(),
  verdict: z.enum(["fraud", "legit"]),
  returnTo: z.string().startsWith("/").optional(),
});

/**
 * L'utilisateur tranche une alerte. Son verdict :
 *  - clôt l'alerte (traçé dans le journal d'audit) ;
 *  - alimente la réputation partagée (identifiants hachés, une voix par entreprise).
 */
export async function resolveAlert(formData: FormData) {
  const session = await requirePermission("alerts.resolve");
  const { alertId, verdict, returnTo } = schema.parse(Object.fromEntries(formData));
  // Classer « légitime » fait disparaître l'alerte et apprend que l'expéditeur est fiable : validation sur le téléphone.
  if (verdict === "legit") {
    const refused = await consumeApproval(session, "alert.legit", formData.get("approval_id"), alertId);
    if (refused) throw new Error(refused);
  }
  const supabase = await createClient();

  const { data: alert } = await supabase.from("alerts").select("*").eq("id", alertId).single();
  if (!alert) throw new Error("Alerte introuvable");

  await supabase
    .from("alerts")
    .update({ status: verdict, resolved_by: session.member.id, resolved_at: new Date().toISOString() })
    .eq("id", alertId);

  // Identifiants à signaler à la communauté
  const ids: { kind: "email" | "domain" | "iban"; value: string }[] = [];
  if (alert.entity_type === "email" && alert.entity_id) {
    const { data: email } = await supabase.from("emails").select("from_address").eq("id", alert.entity_id).single();
    if (email) {
      ids.push({ kind: "email", value: email.from_address });
      ids.push({ kind: "domain", value: email.from_address.split("@")[1] });
    }
  }
  if (alert.entity_type === "payment" && alert.entity_id) {
    const { data: p } = await supabase.from("payments").select("iban").eq("id", alert.entity_id).single();
    if (p) ids.push({ kind: "iban", value: p.iban });
  }
  for (const id of ids) {
    await supabase.rpc("report_identifier", { org: session.organization.id, kind: id.kind, raw: id.value, verdict });
  }

  await audit({
    organizationId: session.organization.id,
    actorUserId: session.userId,
    action: verdict === "fraud" ? "alert.marked_fraud" : "alert.marked_legit",
    entityType: "alert",
    entityId: alertId,
    metadata: { reported_identifiers: ids.length },
  });

  revalidatePath("/", "layout");
  if (returnTo) redirect(returnTo);
}

const requestSchema = z.object({ alertId: z.uuid(), returnTo: z.string().startsWith("/").optional() });

/**
 * « Demander confirmation au partenaire » : double vérification entre entreprises.
 * La demande part vers la page certifiée du partenaire (jamais vers l'expéditeur du mail).
 */
export async function requestPartnerVerification(formData: FormData) {
  const session = await requirePermission("network.request");
  const { alertId, returnTo } = requestSchema.parse(Object.fromEntries(formData));
  const { verificationTargetForAlert, buildVerificationPayload } = await import("@/core/network/verification");

  const target = await verificationTargetForAlert(alertId);
  if (target.kind !== "member") throw new Error("Ce tiers n'est pas membre du Réseau Sentinelle.");
  const payload = await buildVerificationPayload(alertId, session.organization.name);
  if (!payload) throw new Error("Impossible de préparer la demande.");

  const supabase = await createClient();
  const { data: existing } = await supabase.from("verification_requests").select("id").eq("alert_id", alertId).eq("status", "pending").maybeSingle();
  if (!existing) {
    const { data: req, error } = await supabase
      .from("verification_requests")
      .insert({
        requester_org_id: session.organization.id,
        target_org_id: target.orgId,
        counterparty_id: target.counterpartyId,
        alert_id: alertId,
        subject_type: payload.subjectType,
        subject_id: payload.subjectId,
        question: payload.question,
        context: payload.context,
        requested_by: session.member.id,
      })
      .select("id")
      .single();
    if (error || !req) throw new Error(`Demande impossible : ${error?.message}`);

    const { createAdminClient } = await import("@/lib/supabase/admin");
    await createAdminClient().from("org_notifications").insert({
      organization_id: target.orgId,
      kind: "verification",
      title: `${session.organization.name} vous demande une confirmation`,
      body: payload.question,
      link: "/a-traiter?f=request",
    });
    await audit({
      organizationId: session.organization.id,
      actorUserId: session.userId,
      action: "network.verification_requested",
      entityType: "verification_request",
      entityId: req.id,
      metadata: { partner: target.orgName },
    });
  }
  revalidatePath("/", "layout");
  if (returnTo) redirect(returnTo);
}
