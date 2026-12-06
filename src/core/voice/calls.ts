import "server-only";
import { audit } from "@/core/audit/log";
import { toE164 } from "@/core/notify/out-of-band";
import { placeCall, voiceReady } from "@/core/telephony/provider";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { alertCallText, gather, response, say } from "./spoken";

/**
 * APPELS D'ALERTE CRITIQUE (Twilio Voice).
 *  - Une alerte CRITIQUE appelle ses destinataires ; un message vocal court, sans aucune donnée sensible.
 *  - « Appuyez sur 1 » confirme la réception.
 *  - Sans réponse (ou non confirmé) : son responsable est appelé, une seule fois.
 * Sans identifiants Twilio ni adresse publique (PUBLIC_APP_URL), rien n'est appelé.
 */
export const voiceConfigured = () => voiceReady();
const base = () => env.PUBLIC_APP_URL.replace(/\/$/, "");

/** TwiML de l'appel sortant (lu à la personne qui décroche). */
export function alertCallTwiml(callId: string, level: string) {
  const text = alertCallText(level);
  return response(gather(`${base()}/api/voice/ack?call=${callId}`, `${text} Appuyez sur 1 pour confirmer que vous avez bien reçu ce message.`, env.TWILIO_VOICE), say("Nous n'avons pas eu votre confirmation. Ouvrez l'application Sentinelle dès que possible. Au revoir.", env.TWILIO_VOICE));
}

async function dial(organizationId: string, alertId: string, memberId: string, level: string, depth: number) {
  const db = createAdminClient();
  const { data: m } = await db.from("organization_members").select("phone").eq("id", memberId).eq("organization_id", organizationId).eq("is_active", true).maybeSingle();
  const to = toE164(m?.phone);
  if (!to) return null;
  const { data: row } = await db.from("alert_calls").insert({ organization_id: organizationId, alert_id: alertId, member_id: memberId, depth }).select("id").single();
  if (!row) return null;
  const sid = await placeCall({ to, twiml: alertCallTwiml(row.id, level), answerUrl: `${base()}/api/voice/alert?call=${row.id}`, statusUrl: `${base()}/api/voice/status?call=${row.id}` });
  await db.from("alert_calls").update({ call_sid: sid, status: sid ? "queued" : "failed", updated_at: new Date().toISOString() }).eq("id", row.id);
  return sid ? row.id : null;
}

/** Appel d'un membre à propos d'une alerte ouverte (compétence « call_member » des agents). */
export async function callMemberAboutAlert(organizationId: string, alertId: string, memberId: string) {
  if (!voiceConfigured()) return { placed: false as const, reason: "Les appels ne sont pas configurés (compte Twilio)." };
  const { data: alert } = await createAdminClient().from("alerts").select("level, status").eq("id", alertId).eq("organization_id", organizationId).maybeSingle();
  if (!alert || alert.status !== "open") return { placed: false as const, reason: "Alerte introuvable ou déjà traitée." };
  const id = await dial(organizationId, alertId, memberId, alert.level, 0);
  return id ? { placed: true as const } : { placed: false as const, reason: "Numéro absent ou appel refusé par l'opérateur." };
}

/** Après le routage d'une alerte : seules les alertes critiques déclenchent des appels. */
export async function callForAlert(organizationId: string, alertId: string, level: string, memberIds: string[]) {
  if (level !== "critical" || !voiceConfigured() || !memberIds.length) return { calls: 0 };
  const ids = (await Promise.all(memberIds.slice(0, 3).map((m) => dial(organizationId, alertId, m, level, 0)))).filter(Boolean);
  await audit({ organizationId, actorKind: "system", action: "alert.call_placed", entityType: "alert", entityId: alertId, metadata: { calls: ids.length } });
  return { calls: ids.length };
}

/** La personne a appuyé sur 1. */
export async function acknowledgeCall(callId: string) {
  const db = createAdminClient();
  const { data } = await db.from("alert_calls").update({ acknowledged_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", callId).is("acknowledged_at", null).select("organization_id, alert_id, member_id").maybeSingle();
  if (data) await audit({ organizationId: data.organization_id, actorKind: "system", action: "alert.call_acknowledged", entityType: "alert", entityId: data.alert_id, metadata: { member: data.member_id } });
  return !!data;
}

const FINAL = new Set(["completed", "no-answer", "busy", "failed", "canceled"]);

/** Suivi de l'appel. Terminé sans confirmation → appel du responsable (une seule fois, un seul niveau). */
export async function onCallStatus(callId: string, status: string, answeredBy: string | null) {
  const db = createAdminClient();
  const { data: call } = await db.from("alert_calls").select("*").eq("id", callId).maybeSingle();
  if (!call) return;
  await db.from("alert_calls").update({ status, updated_at: new Date().toISOString() }).eq("id", callId);
  if (!FINAL.has(status) || call.acknowledged_at || call.depth > 0 || call.escalated_to) return;
  // Alerte déjà traitée entre-temps : on ne dérange personne
  const { data: alert } = await db.from("alerts").select("status, level").eq("id", call.alert_id).single();
  if (alert?.status !== "open") return;
  const { data: m } = await db.from("organization_members").select("manager_id").eq("id", call.member_id).single();
  if (!m?.manager_id) return;
  const { data: claimed } = await db.from("alert_calls").update({ escalated_to: m.manager_id }).eq("id", callId).is("escalated_to", null).select("id").maybeSingle();
  if (!claimed) return; // un autre rappel de statut l'a déjà fait
  await dial(call.organization_id, call.alert_id, m.manager_id, alert.level, 1);
  await audit({ organizationId: call.organization_id, actorKind: "system", action: "alert.call_escalated", entityType: "alert", entityId: call.alert_id, metadata: { reason: answeredBy?.startsWith("machine") ? "messagerie vocale" : status } });
}
