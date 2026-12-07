import { timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { refreshBlocklist } from "@/core/security/blocklist";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

/**
 * GET /api/cron/shield-blocklist — mise à jour quotidienne de la liste noire VPN / Tor (Vercel Cron, 5 h UTC),
 * avec « Authorization: Bearer <CRON_SECRET> ». Sans CRON_SECRET : 404. Mauvais secret : 401.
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
  const report = await refreshBlocklist(createAdminClient() as unknown as SupabaseClient);
  return Response.json(report, { headers: { "Cache-Control": "no-store" } });
}
