import { timingSafeEqual } from "node:crypto";
import { recoverStuckEvents } from "@/core/events/recovery";
import { env } from "@/lib/env";

/**
 * GET /api/cron/recover-events — reprise planifiée des analyses bloquées (toutes entreprises).
 * Appelée une fois par jour à 4 h par Vercel Cron (vercel.json : Vercel Hobby n'autorise pas plus),
 * avec « Authorization: Bearer <CRON_SECRET> ». Entre deux passages, la reprise se fait à chaque nouvel
 * événement de l'entreprise (bus.ts) et la situation reste visible dans À traiter (src/core/events/unfinished.ts).
 * Sans CRON_SECRET configuré : la route n'existe pas (404). Mauvais secret : 401.
 * Voir src/core/events/recovery.ts pour la règle de reprise.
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
  const result = await recoverStuckEvents({ limit: 20, budgetMs: 45_000 });
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
