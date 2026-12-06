import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { eraseOldEmailBodies } from "@/core/retention/emails";
import { env } from "@/lib/env";

/**
 * GET /api/cron/retention — applique la règle de conservation des mails (une fois par jour).
 * `Authorization: Bearer <CRON_SECRET>` ; sans CRON_SECRET configuré, la route n'existe pas.
 */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!env.CRON_SECRET) return NextResponse.json({ error: "Indisponible." }, { status: 404 });
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  return NextResponse.json({ days: env.EMAIL_BODY_RETENTION_DAYS, ...(await eraseOldEmailBodies(env.EMAIL_BODY_RETENTION_DAYS)) }, { headers: { "cache-control": "no-store" } });
}
