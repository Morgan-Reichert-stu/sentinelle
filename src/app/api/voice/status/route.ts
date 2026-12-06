import { NextResponse, type NextRequest } from "next/server";
import { onCallStatus } from "@/core/voice/calls";
import { twilioParams } from "@/core/voice/twilio-request";

/** POST /api/voice/status?call=<id> — suivi de l'appel d'alerte (Twilio StatusCallback). */
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const p = await twilioParams(req);
  if (!p) return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  const call = req.nextUrl.searchParams.get("call") ?? "";
  if (/^[0-9a-f-]{36}$/.test(call)) await onCallStatus(call, p.CallStatus ?? "", p.AnsweredBy ?? null);
  return new NextResponse(null, { status: 204 });
}
