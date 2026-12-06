import { NextResponse, type NextRequest } from "next/server";
import { answerQuestion } from "@/core/assistant/answer";
import { memberByPhone, twiml, validSignature } from "@/core/assistant/whatsapp";
import { audit } from "@/core/audit/log";
import { env } from "@/lib/env";

/**
 * POST /api/whatsapp — messages WhatsApp reçus par Twilio (webhook « A message comes in »).
 * Signature Twilio obligatoire ; sans identifiants Twilio configurés, la route n'existe pas.
 * La personne est reconnue par son numéro enregistré dans l'équipe.
 */
export const dynamic = "force-dynamic";

const xml = (text: string) => new NextResponse(twiml(text), { headers: { "content-type": "text/xml; charset=utf-8" } });

export async function POST(req: NextRequest) {
  if (!env.TWILIO_AUTH_TOKEN) return NextResponse.json({ error: "Indisponible." }, { status: 404 });
  const params = Object.fromEntries([...(await req.formData()).entries()].map(([k, v]) => [k, String(v)]));
  // L'URL signée est l'adresse publique appelée par Twilio
  const url = env.PUBLIC_APP_URL ? `${env.PUBLIC_APP_URL.replace(/\/$/, "")}/api/whatsapp` : req.nextUrl.href;
  if (!validSignature(req.headers.get("x-twilio-signature"), url, params)) return NextResponse.json({ error: "Signature invalide." }, { status: 403 });

  const member = await memberByPhone(params.From ?? "");
  if (!member) return xml("Ce numéro n'est relié à aucun compte Sentinelle. Demandez à votre administrateur d'enregistrer votre numéro dans Réglages > Équipe.");
  const answer = await answerQuestion({ organizationId: member.organization_id, memberId: member.id, fullName: member.full_name, role: member.role }, params.Body ?? "", "whatsapp");
  await audit({ organizationId: member.organization_id, actorKind: "system", action: "assistant.whatsapp", metadata: { intent: answer.intent } });
  return xml(answer.text);
}
