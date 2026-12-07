import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { ipFrom, isCanaryKey, trip } from "@/core/security/shield";

/** Clé d'API : `stl_live_<32 caractères>` ; seule l'empreinte SHA-256 est stockée. */
export function generateApiKey() {
  const key = `stl_live_${randomBytes(24).toString("base64url")}`;
  return { key, prefix: key.slice(0, 14), hash: hashKey(key) };
}

const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

export type ApiPrincipal = { organizationId: string; keyId: string; scopes: string[] };

/** Vérifie l'en-tête `Authorization: Bearer stl_live_…`. */
export async function authenticateApiKey(header: string | null): Promise<ApiPrincipal | null> {
  const key = header?.match(/^Bearer\s+(stl_live_[A-Za-z0-9_-]{20,64})$/)?.[1];
  if (!key) return null;
  // Clé piégée (trouvée dans un faux fichier de configuration ou le labyrinthe) : l'auteur se dénonce.
  if (isCanaryKey(key)) {
    const { headers } = await import("next/headers");
    const h = await headers();
    await trip(ipFrom(h), "canary_key", "/api/v1", { prefix: key.slice(0, 14) }, 7 * 24 * 60);
    return null;
  }
  const db = createAdminClient();
  const { data } = await db.from("api_keys").select("id, organization_id, scopes, revoked_at").eq("key_hash", hashKey(key)).maybeSingle();
  if (!data || data.revoked_at) return null;
  await db.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return { organizationId: data.organization_id, keyId: data.id, scopes: data.scopes };
}

/** Limite par clé (60 requêtes par minute), partagée entre tous les serveurs (table rate_limits). */
export async function rateLimit(keyId: string): Promise<boolean> {
  const { isLimited } = await import("@/core/security/rate-limit");
  return !(await isLimited("apiKey", keyId));
}
