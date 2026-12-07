import { NextResponse } from "next/server";
import { z } from "zod";
import { ingest } from "@/core/integrations/ingest";
import { pivotRecord } from "@/core/integrations/pivot";
import { apiError, featureOff, guard, readJson } from "../_lib";

const body = z.object({ source: z.string().regex(/^[a-z0-9-]{2,40}$/).default("api"), record: pivotRecord });

/**
 * POST /api/v1/events — un outil tiers envoie un événement au format pivot
 * (nouvel IBAN, mail reçu, paiement préparé). Sentinelle l'analyse aussitôt.
 */
export async function POST(req: Request) {
  const off = await featureOff("api_v1");
  if (off) return off;
  const principal = await guard(req, "events:write");
  if (principal instanceof NextResponse) return principal;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "invalid_request", parsed.error.issues.map((i) => `${i.path.join(".")} : ${i.message}`).join(" ; "));

  try {
    const result = await ingest(principal.organizationId, parsed.data.source, parsed.data.record);
    return NextResponse.json(result, { status: result.status === "created" ? 201 : 200 });
  } catch (e) {
    console.error("[api/v1/events]", e);
    return apiError(500, "internal_error", "L'événement n'a pas pu être traité.");
  }
}
