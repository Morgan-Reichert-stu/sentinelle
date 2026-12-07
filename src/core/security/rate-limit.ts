import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "./client-ip";
import { noteRateLimited } from "./shield";

/**
 * LIMITES D'USAGE, partagées entre tous les serveurs (table rate_limits, fonction atomique hit_rate_limit).
 * Une clé = une action + un identifiant (IP, adresse mail…). Fenêtre fixe.
 * Si la base ne répond pas :
 *  - limites SENSIBLES (connexion, codes, mots de passe, inscription, double authentification, délégation,
 *    clés d'API, réponses sans compte) : on BLOQUE (fail closed) — mieux vaut refuser un instant que laisser
 *    passer une attaque par essais successifs ;
 *  - recherches publiques et confort : on laisse passer, mais on le journalise.
 */
export const LIMITS = {
  loginCodeIp: { max: 10, windowSec: 600 },
  loginCodeEmail: { max: 5, windowSec: 3600 },
  loginVerifyIp: { max: 20, windowSec: 600 },
  // Par adresse visée (essais répartis sur beaucoup d'IP) : compté à chaque ÉCHEC du code mail
  loginVerifyEmail: { max: 10, windowSec: 3600 },
  passwordIp: { max: 10, windowSec: 600 },
  passwordEmail: { max: 5, windowSec: 900 },
  signupCodeIp: { max: 5, windowSec: 3600 },
  signupIp: { max: 10, windowSec: 3600 },
  companyLookupIp: { max: 30, windowSec: 60 },
  personCheckIp: { max: 20, windowSec: 600 },
  joinRequestIp: { max: 5, windowSec: 3600 },
  publicLookupIp: { max: 40, windowSec: 60 },
  tryIp: { max: 10, windowSec: 60 },
  deviceLinkUser: { max: 10, windowSec: 600 },
  totpUser: { max: 8, windowSec: 600 },
  delegationUser: { max: 5, windowSec: 3600 },
  delegationAnswerIp: { max: 20, windowSec: 600 },
  apiKey: { max: 60, windowSec: 60 },
  newsletterIp: { max: 5, windowSec: 600 },
  guestConfirmIp: { max: 20, windowSec: 600 },
  // Par demande de confirmation, compté à chaque ÉCHEC sur les 4 derniers caractères de l'IBAN :
  // « limité » au 5e échec (hits > 4) → la demande expire. Donc au plus 5 essais.
  guestConfirmRequest: { max: 4, windowSec: 7 * 86_400 },
  // Code SMS d'un contact de confiance (certification, étape 4) : compté à chaque échec, par contact
  contactCodeChannel: { max: 4, windowSec: 86_400 },
  // Réponse d'un membre à une demande de confirmation (4 derniers caractères de l'IBAN) : par demande
  memberConfirmRequest: { max: 4, windowSec: 7 * 86_400 },
  // Signalements à la base de menaces, par entreprise
  threatReportOrg: { max: 20, windowSec: 86_400 },
} as const;
export type LimitName = keyof typeof LIMITS;

/** Limites pour lesquelles une base indisponible vaut « limité ». */
const FAIL_CLOSED: ReadonlySet<LimitName> = new Set<LimitName>([
  "loginCodeIp",
  "loginCodeEmail",
  "loginVerifyIp",
  "loginVerifyEmail",
  "passwordIp",
  "passwordEmail",
  "signupCodeIp",
  "signupIp",
  "totpUser",
  "deviceLinkUser",
  "delegationUser",
  "delegationAnswerIp",
  "apiKey",
  "guestConfirmIp",
  "guestConfirmRequest",
  "contactCodeChannel",
  "memberConfirmRequest",
  "threatReportOrg",
]);

export async function isLimited(name: LimitName, id: string): Promise<boolean> {
  const { max, windowSec } = LIMITS[name];
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", { p_key: `${name}:${id.toLowerCase()}`, p_window_seconds: windowSec, p_max: max });
  if (error) {
    console.error("[rate-limit] indisponible", name, error.message);
    return FAIL_CLOSED.has(name);
  }
  // Limite sensible dépassée : on le note pour le bouclier (bannissement auto au 30e dépassement en 10 min).
  if (data === true && FAIL_CLOSED.has(name)) {
    const ip = await clientIp().catch(() => "local");
    void noteRateLimited(ip, name);
  }
  return data === true;
}

/**
 * Lecture SANS compter : la limite est-elle déjà atteinte ? (pour les limites comptées seulement à l'échec,
 * ex. loginVerifyEmail : on vérifie au début, on compte après un code faux).
 */
export async function isAlreadyLimited(name: LimitName, id: string): Promise<boolean> {
  const { max, windowSec } = LIMITS[name];
  const { data, error } = await createAdminClient().from("rate_limits").select("hits, window_start").eq("key", `${name}:${id.toLowerCase()}`).maybeSingle();
  if (error) {
    console.error("[rate-limit] indisponible", name, error.message);
    return FAIL_CLOSED.has(name);
  }
  if (!data) return false;
  if (new Date(data.window_start).getTime() < Date.now() - windowSec * 1000) return false;
  return data.hits >= max;
}

/** Compte un échec et renvoie le nombre d'échecs dans la fenêtre (null si la base ne répond pas). */
export async function countFailure(name: LimitName, id: string): Promise<number | null> {
  const key = `${name}:${id.toLowerCase()}`;
  const db = createAdminClient();
  const { error } = await db.rpc("hit_rate_limit", { p_key: key, p_window_seconds: LIMITS[name].windowSec, p_max: LIMITS[name].max });
  if (error) return null;
  const { data } = await db.from("rate_limits").select("hits").eq("key", key).maybeSingle();
  return data?.hits ?? null;
}

/** Raccourci : limite par adresse IP du visiteur. */
export async function limitByIp(name: LimitName): Promise<boolean> {
  return isLimited(name, await clientIp());
}

export const TOO_MANY = "Trop de tentatives depuis votre connexion. Patientez quelques minutes avant de réessayer.";
