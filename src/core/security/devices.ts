import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { clientIp, ipPrefix } from "./client-ip";
import { sendMail } from "./mailer";
import { hit } from "@/core/activity/track";

/**
 * APPAREILS CONNECTÉS
 * Chaque navigateur reçoit un identifiant aléatoire (cookie httpOnly) ; seule son empreinte est stockée.
 * À chaque connexion : appareil connu → mis à jour ; appareil nouveau → mail « nouvelle connexion »
 * (sauf pour le tout premier appareil du compte). Révoquer un appareil coupe sa session Supabase.
 */
const COOKIE = "stl_device";
const hash = (v: string) => createHash("sha256").update(v).digest("hex");

/** Empreinte de l'appareil courant (crée le cookie si besoin). */
export async function currentDeviceHash(create = false): Promise<string | null> {
  const jar = await cookies();
  let id = jar.get(COOKIE)?.value;
  if (!id && create) {
    id = randomBytes(24).toString("base64url");
    jar.set(COOKIE, id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 395 * 86_400 });
  }
  return id ? hash(id) : null;
}

/** « Chrome sur Windows », « Safari sur iPhone »… à partir de l'en-tête User-Agent. */
export function deviceLabel(ua: string): string {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "appareil inconnu";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Navigateur";
  return `${browser} sur ${os}`;
}

export const isMobileLabel = (label: string) => /iPhone|Android|iPad/.test(label);

function sessionIdFrom(accessToken?: string | null): string | null {
  if (!accessToken) return null;
  try {
    const payload = JSON.parse(Buffer.from(accessToken.split(".")[1], "base64url").toString()) as { session_id?: string };
    return payload.session_id ?? null;
  } catch {
    return null;
  }
}

/** À appeler juste après chaque connexion réussie (code, mot de passe, Google/Microsoft, inscription). */
export async function recordLogin(user: { id: string; email?: string | null }, accessToken?: string | null, opts: { silent?: boolean } = {}) {
  // Compteur de connexions (agrégé par jour, sans identifiant)
  void hit("acces", "connexion", "login");
  try {
    const db = createAdminClient();
    const deviceHash = (await currentDeviceHash(true))!;
    const ua = (await headers()).get("user-agent") ?? "";
    const label = deviceLabel(ua);
    const prefix = ipPrefix(await clientIp());
    const sessionId = sessionIdFrom(accessToken);
    const now = new Date().toISOString();

    const { data: known } = await db.from("user_devices").select("id, revoked_at").eq("user_id", user.id).eq("device_hash", deviceHash).maybeSingle();
    if (known && !known.revoked_at) {
      await db.from("user_devices").update({ last_seen_at: now, label, ip_prefix: prefix, session_id: sessionId }).eq("id", known.id);
      return { isNew: false, label };
    }
    const { count } = await db.from("user_devices").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("revoked_at", null);
    if (known) await db.from("user_devices").update({ revoked_at: null, last_seen_at: now, label, ip_prefix: prefix, session_id: sessionId, trusted_phone: false }).eq("id", known.id);
    else await db.from("user_devices").insert({ user_id: user.id, device_hash: deviceHash, label, ip_prefix: prefix, session_id: sessionId });

    // Premier appareil du compte (inscription) : pas d'alerte
    if ((count ?? 0) > 0 && user.email && !opts.silent) {
      const when = new Date().toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });
      await sendMail({
        to: user.email,
        subject: "Nouvelle connexion à votre compte Sentinelle",
        text:
          `Bonjour,\n\nVotre compte Sentinelle vient d'être ouvert depuis un nouvel appareil :\n${label}, le ${when}${prefix ? ` (réseau ${prefix})` : ""}.\n\n` +
          `Si c'est vous, il n'y a rien à faire.\n\n` +
          `Si ce n'est pas vous : ouvrez Réglages > Sécurité (${env.APP_URL}/settings/securite), cliquez sur « Déconnecter tous les appareils », puis prévenez l'administrateur de votre entreprise. Ne communiquez jamais un code de connexion, même à quelqu'un qui se présente comme Sentinelle.\n\nL'équipe Sentinelle`,
      });
    }
    return { isNew: true, label };
  } catch (e) {
    // Une alerte qui échoue ne doit jamais empêcher la connexion
    console.error("[devices] enregistrement impossible", (e as Error).message);
    return { isNew: false, label: "" };
  }
}

/** Appareils actifs de la personne connectée, l'appareil courant en premier. */
export async function listDevices(userId: string) {
  const current = await currentDeviceHash();
  const { data } = await createAdminClient().from("user_devices").select("id, device_hash, label, ip_prefix, trusted_phone, first_seen_at, last_seen_at").eq("user_id", userId).is("revoked_at", null).order("last_seen_at", { ascending: false });
  return (data ?? [])
    .map(({ device_hash, ...d }) => ({ ...d, current: device_hash === current }))
    .sort((a, b) => Number(b.current) - Number(a.current));
}

/** Révoque un appareil : sa session est supprimée (plus de renouvellement), il disparaît de la liste. */
export async function revokeDevice(userId: string, deviceId: string) {
  const db = createAdminClient();
  const { data: d } = await db.from("user_devices").select("id, session_id").eq("id", deviceId).eq("user_id", userId).maybeSingle();
  if (!d) return false;
  if (d.session_id) await db.rpc("revoke_auth_session", { p_user: userId, p_session: d.session_id });
  await db.from("user_devices").update({ revoked_at: new Date().toISOString(), trusted_phone: false, session_id: null }).eq("id", d.id);
  return true;
}
