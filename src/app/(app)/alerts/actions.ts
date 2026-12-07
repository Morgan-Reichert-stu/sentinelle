"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { saveVerificationSecret } from "@/core/network/verification";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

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
  // Écrit par le serveur (fonction système) : les clients n'appellent plus report_identifier directement
  // (sinon la limite de signalements se contournait par l'API). Le rôle est vérifié par requirePermission.
  if (verdict === "fraud" || verdict === "legit") {
    const admin = createAdminClient();
    for (const id of ids) {
      await admin.rpc("report_identifier_system", { org: session.organization.id, kind: id.kind, raw: id.value, verdict });
    }
  }

  // Alerte de quartier : les autres entreprises qui ont ce partenaire sont prévenues (sans savoir qui a signalé)
  if (verdict === "fraud" && ids.length) {
    const { data: inv } = await supabase.from("investigations").select("counterparty_id").eq("id", alert.investigation_id).maybeSingle();
    if (inv?.counterparty_id) {
      const { broadcastFraudForCounterparty } = await import("@/core/network/collective-alert");
      await broadcastFraudForCounterparty({
        reporterOrgId: session.organization.id,
        counterpartyId: inv.counterparty_id,
        identifiers: ids,
        category: alert.category ?? (ids.some((i) => i.kind === "iban") ? "fake_rib" : "phishing"),
      });
    }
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
  if (returnTo) redirect(safeNext(returnTo));
}

const requestSchema = z.object({
  alertId: z.uuid(),
  returnTo: z.string().startsWith("/").optional(),
  /** Tiers hors réseau : canal du lien à usage unique envoyé au contact de confiance. */
  channel: z.enum(["sms", "email"]).optional(),
});

/**
 * « Demander confirmation au partenaire » : double vérification entre entreprises.
 * La demande part vers la page certifiée du partenaire (jamais vers l'expéditeur du mail).
 */
export async function requestPartnerVerification(formData: FormData) {
  const session = await requirePermission("network.request");
  const { alertId, returnTo, channel } = requestSchema.parse(Object.fromEntries(formData));
  const { verificationTargetForAlert, buildVerificationPayload } = await import("@/core/network/verification");

  const target = await verificationTargetForAlert(alertId);
  if (target.kind === "unknown") throw new Error("Aucun tiers identifié pour cette alerte.");
  if (target.kind === "not_member" && !target.guest) throw new Error("Ce tiers n'est pas membre du Réseau Sentinelle et n'a pas de contact de confiance.");
  const payload = await buildVerificationPayload(alertId, session.organization.name);
  if (!payload) throw new Error("Impossible de préparer la demande.");

  // L'alerte doit appartenir à l'entreprise de la session (lecture sous RLS) ; la demande est ensuite
  // écrite par le serveur seulement (migration 0027) : cible, question et contexte calculés ici.
  const supabase = await createClient();
  const { data: own } = await supabase.from("alerts").select("id").eq("id", alertId).eq("organization_id", session.organization.id).maybeSingle();
  if (!own) throw new Error("Alerte introuvable.");
  const db = createAdminClient();
  const { data: existing } = await db.from("verification_requests").select("id").eq("alert_id", alertId).eq("requester_org_id", session.organization.id).eq("status", "pending").maybeSingle();

  // ---- Tiers HORS RÉSEAU : lien à usage unique vers le contact de confiance (sans compte)
  if (!existing && target.kind === "not_member" && target.guest) {
    const guest = target.guest;
    const chosen = guest.channels.find((c) => c.channel === channel) ?? guest.channels[0];
    const { newGuestToken, GUEST_LINK_COOKIE } = await import("@/core/network/guest-verification");
    const { token, hash, expiresAt } = newGuestToken();
    const { data: req, error } = await db
      .from("verification_requests")
      .insert({
        requester_org_id: session.organization.id,
        target_org_id: null,
        guest_contact_id: guest.contactId,
        guest_token_hash: hash,
        guest_channel: chosen.channel,
        guest_expires_at: expiresAt,
        expires_at: expiresAt,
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
    if (error || !req) throw new Error("Demande impossible pour le moment. Réessayez.");
    await saveVerificationSecret(req.id, payload.secret);

    // Envoi du SMS / mail : SIMULÉ EN DÉMO (aucun fournisseur SMS branché).
    // On garde le lien dans un cookie de démo pour pouvoir l'ouvrir depuis l'interface.
    const { env } = await import("@/lib/env");
    if (env.DEMO_MODE) {
      const { cookies } = await import("next/headers");
      (await cookies()).set(GUEST_LINK_COOKIE, JSON.stringify({ id: req.id, token, to: chosen.masked, channel: chosen.channel }), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 48 * 3600,
      });
    }
    await audit({
      organizationId: session.organization.id,
      actorUserId: session.userId,
      action: "network.guest_verification_requested",
      entityType: "verification_request",
      entityId: req.id,
      metadata: { channel: chosen.channel, counterparty: target.counterpartyName },
    });
  }

  if (!existing && target.kind === "member") {
    const { data: req, error } = await db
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
    if (error || !req) throw new Error("Demande impossible pour le moment. Réessayez.");
    await saveVerificationSecret(req.id, payload.secret);

    await db.from("org_notifications").insert({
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
  if (returnTo) redirect(safeNext(returnTo));
}
