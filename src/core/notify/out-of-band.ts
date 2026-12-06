import "server-only";
import { audit } from "@/core/audit/log";
import { messagingReady, sendTextMessage } from "@/core/telephony/provider";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * ALERTE HORS MESSAGERIE — SMS ou WhatsApp (Twilio ou Telnyx).
 * Si la boîte mail est compromise, le fraudeur peut y cacher les alertes : on prévient donc
 * aussi sur le téléphone. Le message ne contient ni lien (un lien dans un SMS est un réflexe
 * d'hameçonnage), ni montant, ni IBAN, ni nom de tiers : seulement « une alerte vous attend ».
 * Sans opérateur configuré, rien n'est envoyé. Un échec d'envoi ne bloque jamais l'alerte.
 */
const LEVELS: Record<string, string> = { low: "à vérifier", medium: "à vérifier", high: "risque élevé", critical: "risque critique" };

/** Envoi de messages configuré (Twilio ou Telnyx). */
export const twilioConfigured = () => messagingReady();

/** Numéro français ou international → format E.164 (+33612345678). null si illisible. */
export function toE164(raw: string | null | undefined) {
  if (!raw) return null;
  const d = raw.replace(/[\s.()-]/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(d)) return d;
  if (/^00[1-9]\d{7,14}$/.test(d)) return `+${d.slice(2)}`;
  if (/^0[1-9]\d{8}$/.test(d)) return `+33${d.slice(1)}`;
  return null;
}

export function alertSmsText(level: string) {
  return `Sentinelle : une alerte (${LEVELS[level] ?? "à vérifier"}) vous attend. Ouvrez l'application Sentinelle pour la traiter. Ce message ne contient aucun lien : ne suivez jamais un lien reçu par SMS.`;
}

/** Envoi par l'opérateur configuré (Twilio ou Telnyx). */
export const sendText = (to: string, body: string) => sendTextMessage(to, body);

export async function notifyAlertOutOfBand(organizationId: string, alertId: string, level: string, memberIds: string[]) {
  if (!twilioConfigured() || !memberIds.length) return { sent: 0, failed: 0, skipped: memberIds.length };
  const { data: members } = await createAdminClient().from("organization_members").select("id, phone").eq("organization_id", organizationId).eq("is_active", true).in("id", memberIds);
  const numbers = [...new Set((members ?? []).map((m) => toE164(m.phone)).filter((n): n is string => !!n))];
  const results = await Promise.all(numbers.map((n) => sendText(n, alertSmsText(level)).catch(() => false)));
  const sent = results.filter(Boolean).length;
  const out = { sent, failed: results.length - sent, skipped: memberIds.length - numbers.length };
  await audit({ organizationId, actorKind: "system", action: "alert.out_of_band_sent", entityType: "alert", entityId: alertId, metadata: { ...out } });
  return out;
}
