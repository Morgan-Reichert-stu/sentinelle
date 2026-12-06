import { NextResponse } from "next/server";
import { secondFactorPending } from "@/core/auth/second-factor";
import { agentActivity } from "@/core/pool/activity";
import { createClient } from "@/lib/supabase/server";

/** GET /api/agent-activity — activité des agents de SON entreprise (notifications, propositions, constats, exécutions). */
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (await secondFactorPending(user.id)) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { data: m } = await supabase.from("organization_members").select("organization_id").eq("user_id", user.id).eq("is_active", true).order("created_at").limit(1).maybeSingle();
  if (!m) return NextResponse.json({ error: "Aucune entreprise" }, { status: 403 });
  return NextResponse.json(await agentActivity(m.organization_id), { headers: { "cache-control": "no-store" } });
}
