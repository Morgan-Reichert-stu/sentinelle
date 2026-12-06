import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SCENARIOS } from "@/core/demo/scenarios";
import { launchScenario } from "@/core/pool/live";
import { clientIp, createLimiter } from "@/core/pool/rate-limit";
import { env } from "@/lib/env";

/**
 * POST /api/agents-live/simulate { scenario } — fait arriver un mail simulé chez l'entreprise
 * de DÉMONSTRATION ; le pool d'agents l'analyse en direct. Scénarios fixes uniquement.
 * Limité : 6 lancements par minute et par adresse, 30 au total par minute.
 */
const perIp = createLimiter(6);
const global = createLimiter(30);

export async function POST(req: NextRequest) {
  if (!env.DEMO_MODE || !env.AGENT_POOL) return NextResponse.json({ error: "Indisponible." }, { status: 404 });
  if (perIp(clientIp(req.headers)) || global("all")) return NextResponse.json({ error: "Trop de lancements, patientez une minute." }, { status: 429 });
  const body = await req.json().catch(() => null);
  const parsed = z.object({ scenario: z.enum(SCENARIOS) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Scénario inconnu." }, { status: 400 });
  try {
    return NextResponse.json(await launchScenario(parsed.data.scenario), { status: 202 });
  } catch (e) {
    console.error("[agents-live] lancement impossible", e);
    return NextResponse.json({ error: "Lancement impossible pour le moment." }, { status: 500 });
  }
}
