import "server-only";
import type { NextRequest } from "next/server";
import { validSignature } from "@/core/assistant/whatsapp";
import { isTelnyx, verifyTelnyx } from "@/core/telephony/provider";
import { env } from "@/lib/env";

/**
 * Lit et authentifie une requête de l'opérateur (appels) : signature Twilio sur l'adresse publique
 * et les paramètres, ou signature Ed25519 de Telnyx sur le corps brut. Refus = null.
 */
export async function twilioParams(req: NextRequest): Promise<Record<string, string> | null> {
  if (!env.PUBLIC_APP_URL) return null;
  const raw = await req.text();
  const form = () => Object.fromEntries(new URLSearchParams(raw).entries());
  if (isTelnyx()) {
    if (!verifyTelnyx(req.headers.get("telnyx-signature-ed25519"), req.headers.get("telnyx-timestamp"), raw)) return null;
    if ((req.headers.get("content-type") ?? "").includes("json")) {
      try {
        return Object.fromEntries(Object.entries(JSON.parse(raw) as Record<string, unknown>).map(([k, v]) => [k, String(v ?? "")]));
      } catch {
        return null;
      }
    }
    return form();
  }
  if (!env.TWILIO_AUTH_TOKEN) return null;
  const params = form();
  const url = `${env.PUBLIC_APP_URL.replace(/\/$/, "")}${req.nextUrl.pathname}${req.nextUrl.search}`;
  return validSignature(req.headers.get("x-twilio-signature"), url, params) ? params : null;
}
