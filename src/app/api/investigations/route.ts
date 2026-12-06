import { secondFactorPending } from "@/core/auth/second-factor";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const query = z.object({ entityType: z.enum(["email", "payment", "bank_account"]), entityId: z.uuid() });

/**
 * Dernière enquête d'une entité, avec ses étapes. Interrogé en boucle par le
 * panneau "enquête en direct". La RLS garantit qu'on ne lit que son entreprise.
 */
export async function GET(req: NextRequest) {
  const parsed = query.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  // Second facteur : sans clé d'accès présentée, aucune donnée
  if (await secondFactorPending(user.id)) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const { data } = await supabase
    .from("investigations")
    .select("id, status, risk_score, risk_level, novelty, pressure, stakes, summary, recommendation, ai_model, investigation_steps(id, label, outcome, tool)")
    .eq("entity_type", parsed.data.entityType)
    .eq("entity_id", parsed.data.entityId)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) return NextResponse.json({ investigation: null });
  return NextResponse.json({
    investigation: { ...data, investigation_steps: [...data.investigation_steps].sort((a, b) => a.id - b.id) },
  });
}
