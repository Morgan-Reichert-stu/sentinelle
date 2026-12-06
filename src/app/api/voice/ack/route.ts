import { NextResponse, type NextRequest } from "next/server";
import { acknowledgeCall } from "@/core/voice/calls";
import { response, say } from "@/core/voice/spoken";
import { twilioParams } from "@/core/voice/twilio-request";
import { env } from "@/lib/env";

/** POST /api/voice/ack?call=<id> — la personne a tapé une touche pendant l'appel d'alerte. */
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const p = await twilioParams(req);
  if (!p) return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  const call = req.nextUrl.searchParams.get("call") ?? "";
  const ok = p.Digits === "1" && /^[0-9a-f-]{36}$/.test(call) && (await acknowledgeCall(call));
  const text = ok ? "Merci, c'est confirmé. Ouvrez l'application Sentinelle pour traiter l'alerte. Au revoir." : "Ouvrez l'application Sentinelle dès que possible. Au revoir.";
  return new NextResponse(response(say(text, env.TWILIO_VOICE)), { headers: { "content-type": "text/xml; charset=utf-8" } });
}
