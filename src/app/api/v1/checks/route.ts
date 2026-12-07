import { NextResponse } from "next/server";
import { z } from "zod";
import { runCheck } from "@/core/integrations/checks";
import { SIREN_PATTERN } from "@/lib/siren";
import { apiError, featureOff, guard, readJson } from "../_lib";

const body = z
  .object({
    iban: z.string().min(15).max(40).optional(),
    email: z.email().optional(),
    counterparty: z.object({ siren: z.string().regex(SIREN_PATTERN).optional(), name: z.string().max(200).optional() }).optional(),
  })
  .refine((b) => b.iban || b.email, "Indiquez au moins un IBAN ou un email.");

/** POST /api/v1/checks — « cet IBAN / ce mail est-il fiable pour ce tiers ? » (instantané). */
export async function POST(req: Request) {
  // Vérification en lecture : reste ouverte pendant la lecture seule générale
  const off = await featureOff("api_v1", { writes: false });
  if (off) return off;
  const principal = await guard(req, "checks:read");
  if (principal instanceof NextResponse) return principal;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return apiError(400, "invalid_request", parsed.error.issues.map((i) => i.message).join(" ; "));
  return NextResponse.json(await runCheck(principal.organizationId, parsed.data));
}
