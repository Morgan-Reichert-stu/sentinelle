import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { quickCheck } from "@/core/verify/quick-check";

/**
 * ESSAI EN DIRECT du site vitrine : la vraie vérification de l'écran « Vérifier », sans compte.
 * - Contexte : l'entreprise de démonstration (Nova Services, fictive) en mode démo, sinon aucun
 *   partenaire (seuls le réseau certifié, la base de menaces et les registres comptent).
 * - Public mais limité : 10 essais par minute et par adresse IP ; rien n'est enregistré.
 * - Réponse réduite : verdict, titre, raisons ; jamais de numéro de rappel ni d'identifiant interne.
 */
const hits = new Map<string, { n: number; at: number }>();
function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.at > 60_000) {
    hits.set(ip, { n: 1, at: now });
    if (hits.size > 5000) hits.clear();
    return false;
  }
  return ++h.n > 10;
}

const NO_ORG = "00000000-0000-0000-0000-000000000000";
let demoOrg: string | null | undefined;
async function contextOrg() {
  if (!env.DEMO_MODE) return NO_ORG;
  if (demoOrg === undefined) {
    const { data } = await createAdminClient().from("organizations").select("id").eq("name", "Nova Services").limit(1).maybeSingle();
    demoOrg = data?.id ?? null;
  }
  return demoOrg ?? NO_ORG;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return NextResponse.json({ error: "Beaucoup d'essais d'un coup : patientez une minute." }, { status: 429 });
  const parsed = z.object({ q: z.string().trim().min(3).max(120) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Collez un IBAN, une adresse mail, un numéro ou un site." }, { status: 400 });
  try {
    const org = await contextOrg();
    const r = await quickCheck(org, parsed.data.q);
    if ("error" in r) return NextResponse.json({ error: r.error }, { status: 400 });
    return NextResponse.json({
      verdict: r.verdict,
      title: r.title,
      display: r.display,
      reasons: r.reasons.slice(0, 4),
      certifiedBy: r.owner ? { name: r.owner.name, level: r.owner.level } : null,
      demo: org !== NO_ORG,
    });
  } catch {
    return NextResponse.json({ error: "Vérification indisponible pour l'instant." }, { status: 503 });
  }
}
