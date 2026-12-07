import "server-only";
import { NextResponse } from "next/server";
import { authenticateApiKey, rateLimit, type ApiPrincipal } from "@/core/integrations/api-keys";
import { activeSanction } from "@/core/staff/sanctions";
import { featureGuard, type FeatureKey } from "@/core/staff/features";

/** Erreur JSON homogène pour toute l'API publique. */
export const apiError = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });

/** Authentification par clé + portée + limite de débit. */
export async function guard(req: Request, scope: string): Promise<ApiPrincipal | NextResponse> {
  const principal = await authenticateApiKey(req.headers.get("authorization"));
  if (!principal) return apiError(401, "unauthorized", "Clé d'API absente, invalide ou révoquée.");
  if (!principal.scopes.includes(scope)) return apiError(403, "forbidden", `Portée requise : ${scope}`);
  if (!(await rateLimit(principal.keyId))) return apiError(429, "rate_limited", "Trop de requêtes : 60 par minute maximum.");
  // Entreprise suspendue ou bannie par l'équipe Sentinelle : plus d'accès par l'API
  const sanction = await activeSanction(principal.organizationId).catch(() => null);
  if (sanction?.kind === "suspended" || sanction?.kind === "banned") {
    return apiError(403, "organization_suspended", "L'accès de votre entreprise à l'API Sentinelle est suspendu. Contactez l'équipe Sentinelle.");
  }
  return principal;
}

/** Coupe-circuit de l'équipe (table feature_flags) : 503 JSON avec le message prévu, sinon null. */
export async function featureOff(key: Exclude<FeatureKey, "global_readonly">, opts?: { writes?: boolean }): Promise<NextResponse | null> {
  const message = await featureGuard(key, opts);
  return message ? NextResponse.json({ error: { code: "feature_disabled", message } }, { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "300" } }) : null;
}

const MAX_BODY = 200_000;

/**
 * Lit le corps JSON en flux et s'arrête au-delà de 200 Ko, même sans en-tête Content-Length
 * (envoi « chunked ») : un corps géant n'est jamais chargé en mémoire.
 */
export async function readJson(req: Request): Promise<unknown | null> {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return null;
  if (!req.body) return null;
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const buf = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    buf.set(c, offset);
    offset += c.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(buf));
  } catch {
    return null;
  }
}
