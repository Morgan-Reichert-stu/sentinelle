import { secondFactorPending } from "@/core/auth/second-factor";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Dernière alerte ouverte (pour les notifications en direct). RLS : son entreprise uniquement. */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  // Second facteur : sans clé d'accès présentée, aucune donnée
  if (await secondFactorPending(user.id)) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const { data } = await supabase
    .from("alerts")
    .select("id, title, level, entity_type, entity_id, created_at, investigations(summary, recommendation)")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return NextResponse.json({ alert: data ?? null });
}
