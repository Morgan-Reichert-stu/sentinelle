import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { toE164 } from "@/core/notify/out-of-band";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * WHATSAPP (Twilio) — signature des requêtes et identification de la personne.
 * Signature Twilio : HMAC-SHA1 (jeton d'authentification) de l'URL appelée + paramètres triés.
 */
export function twilioSignature(authToken: string, url: string, params: Record<string, string>) {
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  return createHmac("sha1", authToken).update(data, "utf8").digest("base64");
}

export function validSignature(given: string | null, url: string, params: Record<string, string>) {
  if (!given || !env.TWILIO_AUTH_TOKEN) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(twilioSignature(env.TWILIO_AUTH_TOKEN, url, params));
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Le numéro WhatsApp doit être celui d'UN membre actif, avec un compte Sentinelle.
 * Numéro inconnu ou présent dans plusieurs entreprises : aucune réponse sur les données.
 */
export async function memberByPhone(from: string) {
  const phone = toE164(from.replace(/^whatsapp:/, ""));
  if (!phone) return null;
  const { data } = await createAdminClient().from("organization_members").select("id, organization_id, full_name, role, phone").eq("is_active", true).not("user_id", "is", null).not("phone", "is", null);
  const matches = (data ?? []).filter((m) => toE164(m.phone) === phone);
  return matches.length === 1 ? matches[0] : null;
}

export const twiml = (text: string) =>
  `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").slice(0, 1500)}</Message></Response>`;
