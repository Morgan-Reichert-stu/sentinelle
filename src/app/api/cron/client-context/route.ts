import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { refreshAllClientContexts } from "@/core/context/build";
import { env } from "@/lib/env";

/**
 * GET /api/cron/client-context — reconstruit chaque jour le contexte de chaque entreprise.
 * `Authorization: Bearer <CRON_SECRET>` ; sans CRON_SECRET configuré, la route n'existe pas.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  if (!env.CRON_SECRET) return NextResponse.json({ error: "Indisponible." }, { status: 404 });
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  return NextResponse.json(await refreshAllClientContexts(), { headers: { "cache-control": "no-store" } });
}
