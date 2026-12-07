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
import { sanctionGuard } from "@/core/staff/sanctions";
import { featureGuard } from "@/core/staff/features";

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
  // Signalement à la base de menaces et alerte de quartier : sautés (l'alerte est quand même close) si
  // l'entreprise a le réseau restreint ou si l'équipe a coupé les signalements.
  const reportRefused = ids.length ? (await sanctionGuard(session.organization.id, "network")) ?? (await featureGuard("threat_reports")) : null;
  if (reportRefused) ids.length = 0;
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
  channel: z.enum(["email"]).optional(),
});

/**
 * « Demander confirmation au partenaire » : double vérification entre entreprises.
 * La demande part vers la page certifiée du partenaire (jamais vers l'expéditeur du mail).
 */
export async function requestPartnerVerification(formData: FormData) {
  const session = await requirePermission("network.request");
  const { alertId, returnTo, channel } = requestSchema.parse(Object.fromEntries(formData));
  const refused = (await sanctionGuard(session.organization.id, "network")) ?? (await featureGuard("verification_requests"));
  if (refused) throw new Error(refused);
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
    const { newGuestToken } = await import("@/core/network/guest-verification");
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

    // Lien à usage unique envoyé par mail au contact de confiance (jamais à l'expéditeur du message suspect).
    // Le lien part TOUJOURS vers l'adresse officielle (APP_URL), jamais vers un hôte tiré de la requête.
    const { env } = await import("@/lib/env");
    const { sendMail } = await import("@/core/security/mailer");
    const url = `${env.APP_URL.replace(/\/$/, "")}/confirmer/${token}`;
    const sent = await sendMail({
      to: guest.email,
      subject: `${session.organization.name} vous demande une confirmation`,
      text:
        `Bonjour ${guest.contactName},\n\n${session.organization.name} a reçu une demande au nom de ${target.counterpartyName} et souhaite s'assurer qu'elle vient bien de vous :\n« ${payload.question} »\n\n` +
        `Répondez en un clic, sans créer de compte (lien valable 48 heures) :\n${url}\n\n` +
        `Si vous n'êtes pas concerné, ignorez ce mail. Sentinelle ne vous demandera jamais de mot de passe ni de coordonnées bancaires par mail.\n\nL'équipe Sentinelle`,
    });
    if (!sent) console.warn("[vérification] mail au contact de confiance non envoyé");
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
