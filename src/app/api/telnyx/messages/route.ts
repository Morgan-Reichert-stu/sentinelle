import { NextResponse, type NextRequest } from "next/server";
import { answerQuestion } from "@/core/assistant/answer";
import { memberByPhone } from "@/core/assistant/whatsapp";
import { audit } from "@/core/audit/log";
import { toE164 } from "@/core/notify/out-of-band";
import { isTelnyx, sendTextMessage, verifyTelnyx } from "@/core/telephony/provider";

/**
 * POST /api/telnyx/messages — messages reçus par Telnyx (SMS ou WhatsApp), adresse à mettre
 * dans le profil de messagerie. Signature Ed25519 obligatoire. La personne est reconnue par son
 * numéro enregistré dans l'équipe ; la réponse repart par le même canal.
 */
export const dynamic = "force-dynamic";
const seen = new Set<string>(); // Telnyx renvoie un message tant qu'il n'a pas reçu 200 : une seule réponse par message

type Payload = { id?: string; type?: string; direction?: string; text?: string; from?: { phone_number?: string } | string; body?: { from?: string; text?: { body?: string } } };

export async function POST(req: NextRequest) {
  if (!isTelnyx()) return NextResponse.json({ error: "Indisponible." }, { status: 404 });
  const raw = await req.text();
  if (!verifyTelnyx(req.headers.get("telnyx-signature-ed25519"), req.headers.get("telnyx-timestamp"), raw)) return NextResponse.json({ error: "Signature invalide." }, { status: 403 });
  let event: { data?: { event_type?: string; payload?: Payload } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Corps illisible." }, { status: 400 });
  }
  const p = event.data?.payload;
  if (event.data?.event_type !== "message.received" || !p || p.direction === "outbound") return NextResponse.json({ ok: true });
  if (p.id && seen.has(p.id)) return NextResponse.json({ ok: true });
  if (p.id) { seen.add(p.id); if (seen.size > 2000) seen.clear(); }

  const via = (p.type ?? "").toUpperCase() === "WHATSAPP" ? "whatsapp" : "sms";
  const from = toE164((typeof p.from === "string" ? p.from : p.from?.phone_number) ?? p.body?.from ?? "") ?? toE164(`+${(p.body?.from ?? "").replace(/\D/g, "")}`);
  const text = (p.text ?? p.body?.text?.body ?? "").trim();
  if (!from || !text) return NextResponse.json({ ok: true });

  const member = await memberByPhone(from);
  if (!member) {
    await sendTextMessage(from, "Ce numéro n'est relié à aucun compte Sentinelle. Demandez à votre administrateur d'enregistrer votre numéro dans Réglages > Équipe.", via).catch(() => false);
    return NextResponse.json({ ok: true });
  }
  const answer = await answerQuestion({ organizationId: member.organization_id, memberId: member.id, fullName: member.full_name, role: member.role }, text, "whatsapp");
  const sent = await sendTextMessage(from, answer.text, via).catch(() => false);
  await audit({ organizationId: member.organization_id, actorKind: "system", action: "assistant.message", metadata: { intent: answer.intent, via, provider: "telnyx", sent } });
  return NextResponse.json({ ok: true });
}
