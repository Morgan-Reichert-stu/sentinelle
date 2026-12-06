import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { liveSnapshot } from "@/core/pool/live";
import { clientIp, createLimiter } from "@/core/pool/rate-limit";
import { cachedWatchSummary } from "@/core/watch/run";
import { env } from "@/lib/env";

/**
 * GET /api/agents-live — état en direct du pool d'agents sur l'entreprise de DÉMONSTRATION.
 * Public (page /agents, sans connexion), disponible seulement en DEMO_MODE avec AGENT_POOL.
 */
const limited = createLimiter(300);

export async function GET(req: NextRequest) {
  if (!env.DEMO_MODE || !env.AGENT_POOL) return NextResponse.json({ error: "Indisponible." }, { status: 404 });
  if (limited(clientIp(req.headers))) return NextResponse.json({ error: "Trop de requêtes, patientez un instant." }, { status: 429 });
  const id = z.uuid().safeParse(req.nextUrl.searchParams.get("id")).data ?? null;
  // La veille est un complément : si elle est illisible, la page des agents reste disponible.
  const [snapshot, watch] = await Promise.all([liveSnapshot(id), cachedWatchSummary().catch(() => null)]);
  return NextResponse.json({ ...snapshot, watch }, { headers: { "cache-control": "no-store" } });
}
