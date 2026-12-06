import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { can, type Role } from "./permissions";

/**
 * SECOND FACTEUR — témoin « clé d'accès vérifiée » pour la session en cours.
 * Cookie signé (HMAC), lié à l'utilisateur, 12 heures, illisible par le navigateur (httpOnly).
 * Un attaquant qui se connecte avec le code reçu par mail n'a pas ce cookie : la clé d'accès
 * de l'appareil lui est demandée.
 */
const COOKIE = "stl_2fa";
const TTL_SECONDS = 12 * 3600;
const key = () => createHash("sha256").update(`stl-2fa:${env.SUPABASE_SERVICE_ROLE_KEY}`).digest();
const sign = (userId: string, exp: number) => createHmac("sha256", key()).update(`${userId}.${exp}`).digest("base64url");

export async function secondFactorVerified(userId: string) {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return false;
  const [uid, expStr, mac] = raw.split(".");
  const exp = Number(expStr);
  if (uid !== userId || !mac || !Number.isFinite(exp) || exp < Date.now() / 1000) return false;
  const a = Buffer.from(mac);
  const b = Buffer.from(sign(userId, exp));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** À appeler depuis une action serveur, après une vérification WebAuthn réussie. */
export async function markSecondFactor(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  (await cookies()).set(COOKIE, `${userId}.${exp}.${sign(userId, exp)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: TTL_SECONDS });
}

export async function clearSecondFactor() {
  (await cookies()).delete(COOKIE);
}

export async function passkeyCount(userId: string) {
  const { count } = await createAdminClient().from("member_passkeys").select("id", { count: "exact", head: true }).eq("user_id", userId);
  return count ?? 0;
}

/**
 * ok     : rien à demander
 * verify : la personne a une clé d'accès et ne l'a pas encore présentée dans cette session
 * enrol  : valideur de paiements sans clé d'accès, alors que REQUIRE_PASSKEY l'exige
 */
export async function secondFactorGate(userId: string, role: Role): Promise<"ok" | "verify" | "enrol"> {
  const n = await passkeyCount(userId);
  if (n > 0) return (await secondFactorVerified(userId)) ? "ok" : "verify";
  return env.REQUIRE_PASSKEY && can(role, "payment.approve") ? "enrol" : "ok";
}

/** Pour les routes d'API lues par la console : vrai si la personne a une clé d'accès et ne l'a pas présentée. */
export async function secondFactorPending(userId: string) {
  return (await passkeyCount(userId)) > 0 && !(await secondFactorVerified(userId));
}
