import "server-only";
import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * BOUCLIER : pièges (honeypots), clés piégées, bannissement automatique.
 *
 * Principe (asymétrie) : chaque piège doit coûter du temps à l'attaquant et presque rien à Sentinelle.
 *  - Les fausses pages sont générées à partir d'une graine (aucune base, aucune vraie donnée).
 *  - Le ralentissement (tarpit) est plafonné PAR RÉSEAU : au-delà, réponse instantanée, pour qu'un attaquant
 *    ne puisse pas transformer nos pièges en facture (déni de service par le coût).
 *  - On ne stocke jamais l'IP en clair (empreinte HMAC), ni aucun mot de passe tapé dans un faux formulaire.
 *  - Toutes les fausses données sont invalides par construction : IBAN « FR00 … » (clé de contrôle
 *    impossible), domaines en .invalid, clés d'API piégées reconnues au premier usage.
 */

const SECRET = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? "local-shield";
const db = () => createAdminClient() as unknown as SupabaseClient;

export const ipHash = (ip: string) => createHmac("sha256", `shield:${SECRET()}`).update(ip).digest("hex");

/** Marque commune à toutes les clés d'API piégées (6 caractères dérivés du secret serveur). */
const canaryMark = () => createHmac("sha256", `canary:${SECRET()}`).update("stl").digest("base64url").replace(/[^A-Za-z0-9]/g, "").slice(0, 6);

/** Fabrique une fausse clé d'API, reconnue comme piège au premier usage. */
export function canaryKey(seed: string) {
  const tail = createHmac("sha256", `canary-tail:${SECRET()}`).update(seed).digest("base64url").replace(/[^A-Za-z0-9]/g, "").slice(0, 26);
  return `stl_live_${canaryMark()}${tail}`;
}
export const isCanaryKey = (key: string) => key.startsWith(`stl_live_${canaryMark()}`);

/**
 * Chemins pièges : ce que cherchent les robots d'attaque (WordPress, phpMyAdmin, fichiers de configuration,
 * sauvegardes, consoles d'administration). Aucune vraie page de Sentinelle n'y répond.
 */
const TRAP = /^\/(wp-admin|wp-login\.php|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|pma|myadmin|adminer(\.php)?|administrator|admin\.php|admin-backup|backup|backups|db-backup|\.env[^/]*|\.git|\.svn|\.aws|\.ssh|\.ds_store|config\.(php|json|ya?ml)|server-status|cgi-bin|vendor\/phpunit|actuator|boaform|hnap1|api\/internal|api\/admin|internal|debug|_profiler|solr|jenkins|graphql|shell\.php|cmd\.php|c99\.php|r57\.php|wso\.php|webshell|cmd)(\/|$|\?)/i;
export const isTrapPath = (pathname: string) => TRAP.test(pathname);

/** Chemins sensibles où un réseau banni est arrêté (le site vitrine reste lisible pour tout le monde). */
const SENSITIVE = /^\/(login|signup|auth|rejoindre|confirmer|delegation|appareil|valider|api\/(v1|try|lookup|verifications|investigations|alerts|evidence))(\/|$)/;
export const isSensitivePath = (pathname: string) => SENSITIVE.test(pathname);

// Cache par instance (60 s) : évite une requête en base à chaque appel d'un même réseau.
export type BlockReason = "ban" | "network" | null;
const blockCache = new Map<string, { reason: BlockReason; at: number }>();

/** Ce réseau est-il arrêté ? « ban » = bannissement automatique ; « network » = liste noire (VPN, Tor…). */
export async function blockReason(ip: string): Promise<BlockReason> {
  if (!ip || ip === "local") return null;
  const h = ipHash(ip);
  const c = blockCache.get(h);
  if (c && Date.now() - c.at < 60_000) return c.reason;
  const [ban, net] = await Promise.all([
    db().rpc("shield_is_banned", { p_ip_hash: h }),
    db().rpc("shield_network_blocked", { p_ip: ip }),
  ]);
  const reason: BlockReason = !ban.error && ban.data === true ? "ban" : !net.error && net.data === true ? "network" : null;
  if (blockCache.size > 5000) blockCache.clear();
  blockCache.set(h, { reason, at: Date.now() });
  return reason;
}
export const isBanned = async (ip: string) => (await blockReason(ip)) !== null;

export type TripKind = "honeypot" | "canary_key" | "trap_login" | "labyrinth" | "rate_limited" | "banned_request" | "bot_form";

/** Enregistre un déclenchement (et bannit si banMinutes > 0). Renvoie le nombre d'événements du réseau sur 24 h. */
export async function trip(ip: string, kind: TripKind, path: string, detail: Record<string, unknown> = {}, banMinutes = 0): Promise<number> {
  const h = ipHash(ip || "local");
  if (banMinutes > 0) blockCache.set(h, { reason: "ban", at: Date.now() });
  const { data, error } = await db().rpc("shield_trip", { p_ip_hash: h, p_kind: kind, p_path: path, p_detail: detail, p_ban_minutes: banMinutes });
  if (error) console.error("[shield] enregistrement impossible", kind, error.message);
  return typeof data === "number" ? data : 0;
}

/** Dépassement d'une limite d'usage : au 30e en 10 minutes, le réseau est banni 1 heure. */
export async function noteRateLimited(ip: string, path: string) {
  if (!ip || ip === "local") return;
  const { error } = await db().rpc("shield_rate_limited", { p_ip_hash: ipHash(ip), p_path: path });
  if (error) console.error("[shield] limite non enregistrée", error.message);
}

/** IP du visiteur à partir des en-têtes posés par l'hébergeur. */
export function ipFrom(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || "local";
}
