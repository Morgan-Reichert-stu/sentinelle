import { timingSafeEqual } from "node:crypto";
import { runModerationBots } from "@/core/moderation/bots";
import { runEscalation } from "@/core/moderation/escalation";
import { env } from "@/lib/env";

/**
 * GET /api/cron/moderation — robots de modération (toutes entreprises), appelés par Vercel Cron
 * avec « Authorization: Bearer <CRON_SECRET> ». Sans CRON_SECRET : 404. Mauvais secret : 401.
 * Les règles sont dans src/core/moderation/bots.ts (une requête SQL bornée par règle).
 * Puis les règles d'escalade actives (src/core/moderation/escalation.ts, idempotentes par fenêtre).
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(header: string | null): boolean {
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  const given = Buffer.from(header ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req: Request) {
  if (!env.CRON_SECRET) return new Response(null, { status: 404 });
  if (!authorized(req.headers.get("authorization"))) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  const created = await runModerationBots();
  const escalation = await runEscalation();
  return Response.json({ created, escalation }, { headers: { "Cache-Control": "no-store" } });
}
