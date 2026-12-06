import "server-only";
import { createPublicKey, verify } from "node:crypto";
import { env } from "@/lib/env";

/**
 * TÉLÉPHONIE — un seul endroit pour l'opérateur (TELEPHONY_PROVIDER = twilio | telnyx).
 * Messages (SMS / WhatsApp), appels sortants, et contrôle des requêtes entrantes de Telnyx.
 * Les scénarios vocaux (balises Say / Gather) sont les mêmes : Telnyx les lit via TeXML.
 */
export const isTelnyx = () => env.TELEPHONY_PROVIDER === "telnyx";
const channel = () => env.ALERT_CHANNEL || env.TWILIO_CHANNEL;

export const messagingReady = () => (isTelnyx() ? !!(env.TELNYX_API_KEY && env.TELNYX_FROM) : !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM));
export const voiceReady = () =>
  !!env.PUBLIC_APP_URL && (isTelnyx() ? !!(env.TELNYX_API_KEY && env.TELNYX_PUBLIC_KEY && env.TELNYX_TEXML_APP_ID && (env.TELNYX_VOICE_FROM || env.TELNYX_FROM)) : !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && (env.TWILIO_VOICE_FROM || env.TWILIO_FROM)));

const telnyx = (path: string, body: unknown) =>
  fetch(`https://api.telnyx.com/v2${path}`, { method: "POST", headers: { authorization: `Bearer ${env.TELNYX_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
const twilioAuth = () => `Basic ${Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString("base64")}`;

/** Envoie un texte au numéro donné (E.164). `via` force le canal (réponse à un message reçu) ; sinon canal des alertes. */
export async function sendTextMessage(to: string, body: string, via?: "sms" | "whatsapp") {
  const whatsapp = (via ?? channel()) === "whatsapp";
  if (isTelnyx()) {
    const res = whatsapp
      ? await telnyx("/messages/whatsapp", { from: env.TELNYX_FROM, to, whatsapp_message: { type: "text", text: { body } } })
      : await telnyx("/messages", { from: env.TELNYX_FROM, to, text: body, ...(env.TELNYX_MESSAGING_PROFILE_ID ? { messaging_profile_id: env.TELNYX_MESSAGING_PROFILE_ID } : {}) });
    return res.ok;
  }
  const params = new URLSearchParams({ To: whatsapp ? `whatsapp:${to}` : to, From: whatsapp ? `whatsapp:${env.TWILIO_FROM}` : env.TWILIO_FROM, Body: body });
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Messages.json`, { method: "POST", headers: { authorization: twilioAuth(), "content-type": "application/x-www-form-urlencoded" }, body: params, signal: AbortSignal.timeout(8000) });
  return res.ok;
}

/**
 * Appel sortant. Twilio reçoit le scénario directement ; Telnyx vient le chercher à `answerUrl`.
 * Renvoie un identifiant d'appel, ou null si l'opérateur a refusé.
 */
export async function placeCall(input: { to: string; twiml: string; answerUrl: string; statusUrl: string }): Promise<string | null> {
  if (isTelnyx()) {
    const res = await telnyx(`/texml/calls/${encodeURIComponent(env.TELNYX_TEXML_APP_ID)}`, { To: input.to, From: env.TELNYX_VOICE_FROM || env.TELNYX_FROM, Url: input.answerUrl, StatusCallback: input.statusUrl, MachineDetection: "Enable" }).catch(() => null);
    if (!res?.ok) return null;
    const j = (await res.json().catch(() => ({}))) as { call_sid?: string; sid?: string; data?: { call_sid?: string; sid?: string } };
    return j.call_sid ?? j.sid ?? j.data?.call_sid ?? j.data?.sid ?? `telnyx-${Date.now()}`;
  }
  const params = new URLSearchParams({ To: input.to, From: env.TWILIO_VOICE_FROM || env.TWILIO_FROM, Twiml: input.twiml, StatusCallback: input.statusUrl, Timeout: "25", MachineDetection: "Enable" });
  for (const e of ["initiated", "ringing", "answered", "completed"]) params.append("StatusCallbackEvent", e);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Calls.json`, { method: "POST", headers: { authorization: twilioAuth(), "content-type": "application/x-www-form-urlencoded" }, body: params, signal: AbortSignal.timeout(8000) }).catch(() => null);
  return res?.ok ? ((await res.json()) as { sid?: string }).sid ?? null : null;
}

/**
 * Requête entrante de Telnyx : signature Ed25519 de « horodatage|corps brut » (clé publique du compte),
 * horodatage de moins de 5 minutes. Sans clé publique ou sans signature : refusé.
 */
export function verifyTelnyx(signature: string | null, timestamp: string | null, rawBody: string, now = Date.now()) {
  if (!signature || !timestamp || !env.TELNYX_PUBLIC_KEY) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > 300) return false;
  try {
    const raw = Buffer.from(env.TELNYX_PUBLIC_KEY, "base64");
    if (raw.length !== 32) return false;
    const key = createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), raw]), format: "der", type: "spki" });
    return verify(null, Buffer.from(`${timestamp}|${rawBody}`), key, Buffer.from(signature, "base64"));
  } catch {
    return false;
  }
}
