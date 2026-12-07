import { NextResponse } from "next/server";
import { CONNECTORS } from "@/core/integrations/registry";
import { ingest } from "@/core/integrations/ingest";
import { pivotRecord } from "@/core/integrations/pivot";
import { apiError, featureOff, guard, readJson } from "../../_lib";

/**
 * POST /api/v1/webhooks/{connecteur} — l'outil tiers envoie SON format ;
 * le connecteur le traduit vers le modèle pivot.
 */
export async function POST(req: Request, { params }: { params: Promise<{ connector: string }> }) {
  const off = (await featureOff("api_v1")) ?? (await featureOff("integrations_webhooks"));
  if (off) return off;
  const { connector: id } = await params;
  const connector = Object.hasOwn(CONNECTORS, id) ? CONNECTORS[id] : undefined;
  if (!connector) return apiError(404, "unknown_connector", `Connecteur inconnu : ${id}`);
  const principal = await guard(req, "events:write");
  if (principal instanceof NextResponse) return principal;

  const raw = await readJson(req);
  if (!raw) return apiError(400, "invalid_request", "Corps JSON attendu.");
  const pivot = connector.toPivot(raw);
  if (!pivot) return NextResponse.json({ status: "ignored", reason: "Événement non pris en charge par ce connecteur." });
  const parsed = pivotRecord.safeParse(pivot);
  if (!parsed.success) return apiError(400, "invalid_request", parsed.error.issues.map((i) => `${i.path.join(".")} : ${i.message}`).join(" ; "));

  try {
    const result = await ingest(principal.organizationId, connector.id, parsed.data);
    return NextResponse.json({ connector: connector.id, ...result }, { status: result.status === "created" ? 201 : 200 });
  } catch (e) {
    console.error(`[api/v1/webhooks/${id}]`, e);
    return apiError(500, "internal_error", "L'événement n'a pas pu être traité.");
  }
}
