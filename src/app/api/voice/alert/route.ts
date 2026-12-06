import { NextResponse, type NextRequest } from "next/server";
import { alertCallTwiml } from "@/core/voice/calls";
import { twilioParams } from "@/core/voice/twilio-request";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/voice/alert?call=<id> — scénario de l'appel d'alerte, demandé par Telnyx quand la personne décroche. */
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!(await twilioParams(req))) return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  const call = req.nextUrl.searchParams.get("call") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(call)) return NextResponse.json({ error: "Introuvable." }, { status: 404 });
  const { data } = await createAdminClient().from("alert_calls").select("id, alerts(level)").eq("id", call).maybeSingle();
  if (!data) return NextResponse.json({ error: "Introuvable." }, { status: 404 });
  return new NextResponse(alertCallTwiml(data.id, data.alerts?.level ?? "critical"), { headers: { "content-type": "text/xml; charset=utf-8" } });
}
