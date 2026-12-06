import { NextResponse, type NextRequest } from "next/server";
import { memberByPhone } from "@/core/assistant/whatsapp";
import { gather, response, say } from "@/core/voice/spoken";
import { twilioParams } from "@/core/voice/twilio-request";
import { env } from "@/lib/env";

/**
 * POST /api/voice/incoming — quelqu'un appelle le numéro Sentinelle (webhook « A call comes in »).
 * Le numéro d'appelant peut être usurpé : on ne prononce même pas le nom de la personne.
 */
export const dynamic = "force-dynamic";
const xml = (body: string) => new NextResponse(body, { headers: { "content-type": "text/xml; charset=utf-8" } });

export async function POST(req: NextRequest) {
  const p = await twilioParams(req);
  if (!p) return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  const v = env.TWILIO_VOICE;
  const member = await memberByPhone(p.From ?? "");
  if (!member) return xml(response(say("Bonjour, ici Sentinelle. Ce numéro n'est relié à aucun compte. Demandez à votre administrateur d'enregistrer votre numéro. Au revoir.", v), "<Hangup/>"));
  const base = env.PUBLIC_APP_URL.replace(/\/$/, "");
  return xml(response(gather(`${base}/api/voice/answer?turn=1`, "Bonjour, ici l'assistant Sentinelle. Dictez une adresse mail, un site, un numéro ou un IBAN à vérifier. Ou tapez 1 pour savoir ce qui vous attend, 2 si vous pensez être victime d'une fraude, 3 pour votre score de protection.", v), say("Je n'ai rien entendu. Au revoir.", v)));
}
