import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "./client-ip";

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
} as const;
export type LimitName = keyof typeof LIMITS;

/** Limites pour lesquelles une base indisponible vaut « limité ». */
const FAIL_CLOSED: ReadonlySet<LimitName> = new Set<LimitName>([
  "loginCodeIp",
  "loginCodeEmail",
  "loginVerifyIp",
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
]);

export async function isLimited(name: LimitName, id: string): Promise<boolean> {
  const { max, windowSec } = LIMITS[name];
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", { p_key: `${name}:${id.toLowerCase()}`, p_window_seconds: windowSec, p_max: max });
  if (error) {
    console.error("[rate-limit] indisponible", name, error.message);
    return FAIL_CLOSED.has(name);
  }
  return data === true;
}

/** Raccourci : limite par adresse IP du visiteur. */
export async function limitByIp(name: LimitName): Promise<boolean> {
  return isLimited(name, await clientIp());
}

export const TOO_MANY = "Trop de tentatives depuis votre connexion. Patientez quelques minutes avant de réessayer.";
