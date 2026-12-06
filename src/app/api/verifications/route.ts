import { secondFactorPending } from "@/core/auth/second-factor";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/** Statut de la dernière demande de vérification liée à une alerte (RLS : les deux parties). */
export async function GET(req: NextRequest) {
  const alertId = z.uuid().safeParse(req.nextUrl.searchParams.get("alertId"));
  if (!alertId.success) return NextResponse.json({ error: "Paramètre invalide" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  // Second facteur : sans clé d'accès présentée, aucune donnée
  if (await secondFactorPending(user.id)) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { data } = await supabase
    .from("verification_requests")
    .select("id, status")
    .eq("alert_id", alertId.data)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return NextResponse.json({ request: data ?? null });
}
