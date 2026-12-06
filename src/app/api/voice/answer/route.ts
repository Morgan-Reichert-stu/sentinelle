import { NextResponse, type NextRequest } from "next/server";
import { answerQuestion } from "@/core/assistant/answer";
import { memberByPhone } from "@/core/assistant/whatsapp";
import { fromSpeech, gather, response, say, toSpeech } from "@/core/voice/spoken";
import { twilioParams } from "@/core/voice/twilio-request";
import { env } from "@/lib/env";

/** POST /api/voice/answer?turn=N — réponse à ce que la personne a dit ou tapé, puis « autre question ? ». */
export const dynamic = "force-dynamic";
const MAX_TURNS = 5;
const xml = (body: string) => new NextResponse(body, { headers: { "content-type": "text/xml; charset=utf-8" } });

export async function POST(req: NextRequest) {
  const p = await twilioParams(req);
  if (!p) return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  const v = env.TWILIO_VOICE;
  const member = await memberByPhone(p.From ?? "");
  if (!member) return xml(response(say("Au revoir.", v), "<Hangup/>"));
  const turn = Math.max(1, Math.min(MAX_TURNS, Number(req.nextUrl.searchParams.get("turn")) || 1));
  const base = env.PUBLIC_APP_URL.replace(/\/$/, "");
  const question = fromSpeech(p.SpeechResult ?? "", p.Digits);
  if (!question) return xml(response(gather(`${base}/api/voice/answer?turn=${turn}`, "Je n'ai pas compris. Répétez, ou tapez 1, 2 ou 3.", v), say("Au revoir.", v)));
  const answer = await answerQuestion({ organizationId: member.organization_id, memberId: member.id, fullName: member.full_name, role: member.role }, question, "phone");
  const spoken = say(toSpeech(answer.text), v);
  if (turn >= MAX_TURNS) return xml(response(spoken, say("Pour la suite, ouvrez l'application Sentinelle. Au revoir.", v)));
  return xml(response(spoken, gather(`${base}/api/voice/answer?turn=${turn + 1}`, "Une autre question ? Sinon, vous pouvez raccrocher.", v), say("Au revoir.", v)));
}
