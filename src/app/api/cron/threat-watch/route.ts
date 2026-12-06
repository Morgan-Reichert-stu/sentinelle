import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { runThreatWatch } from "@/core/watch/run";
import { env } from "@/lib/env";

/**
 * GET /api/cron/threat-watch — une tournée du veilleur (flux publics officiels).
 * Appelée par un planificateur (cron Vercel, ou `pnpm watch:threats` en local) avec
 * `Authorization: Bearer <CRON_SECRET>`. Sans CRON_SECRET configuré, la route n'existe pas.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  if (!env.CRON_SECRET) return NextResponse.json({ error: "Indisponible." }, { status: 404 });
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  return NextResponse.json(await runThreatWatch(), { headers: { "cache-control": "no-store" } });
}
