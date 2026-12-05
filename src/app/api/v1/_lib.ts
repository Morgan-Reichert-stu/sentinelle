import "server-only";
import { NextResponse } from "next/server";
import { authenticateApiKey, rateLimit, type ApiPrincipal } from "@/core/integrations/api-keys";

/** Erreur JSON homogène pour toute l'API publique. */
export const apiError = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });

/** Authentification par clé + portée + limite de débit. */
export async function guard(req: Request, scope: string): Promise<ApiPrincipal | NextResponse> {
  const principal = await authenticateApiKey(req.headers.get("authorization"));
  if (!principal) return apiError(401, "unauthorized", "Clé d'API absente, invalide ou révoquée.");
  if (!principal.scopes.includes(scope)) return apiError(403, "forbidden", `Portée requise : ${scope}`);
  if (!rateLimit(principal.keyId)) return apiError(429, "rate_limited", "Trop de requêtes : 60 par minute maximum.");
  return principal;
}

export async function readJson(req: Request): Promise<unknown | null> {
  if (Number(req.headers.get("content-length") ?? 0) > 200_000) return null;
  try {
    return await req.json();
  } catch {
    return null;
  }
}
