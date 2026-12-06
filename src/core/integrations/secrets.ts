import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

/**
 * Chiffrement des secrets de connecteurs (AES-256-GCM). Clé : INTEGRATION_SECRET_KEY ;
 * à défaut (développement), dérivée de la clé de service. En production, définir une clé dédiée.
 */
const key = () => createHash("sha256").update(`stl-integrations:${env.INTEGRATION_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY}`).digest();

export function seal(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

export function unseal(sealed: string) {
  const [iv, tag, data] = sealed.split(".").map((p) => Buffer.from(p, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
