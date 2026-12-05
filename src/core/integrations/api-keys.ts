import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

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
  const db = createAdminClient();
  const { data } = await db.from("api_keys").select("id, organization_id, scopes, revoked_at").eq("key_hash", hashKey(key)).maybeSingle();
  if (!data || data.revoked_at) return null;
  await db.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return { organizationId: data.organization_id, keyId: data.id, scopes: data.scopes };
}

/** Limite simple par clé (mémoire du processus) : suffisante pour la démo, Redis en production. */
const buckets = new Map<string, { count: number; reset: number }>();
export function rateLimit(keyId: string, max = 60, windowMs = 60_000) {
  const now = Date.now();
  const b = buckets.get(keyId);
  if (!b || b.reset < now) {
    buckets.set(keyId, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= max;
}
