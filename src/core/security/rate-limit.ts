import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "./client-ip";

/**
 * LIMITES D'USAGE, partagées entre tous les serveurs (table rate_limits, fonction atomique hit_rate_limit).
 * Une clé = une action + un identifiant (IP, adresse mail…). Fenêtre fixe.
 * Si la base ne répond pas, on laisse passer (Supabase Auth garde ses propres limites) mais on le journalise.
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
} as const;
export type LimitName = keyof typeof LIMITS;

export async function isLimited(name: LimitName, id: string): Promise<boolean> {
  const { max, windowSec } = LIMITS[name];
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", { p_key: `${name}:${id.toLowerCase()}`, p_window_seconds: windowSec, p_max: max });
  if (error) {
    console.error("[rate-limit] indisponible", name, error.message);
    return false;
  }
  return data === true;
}

/** Raccourci : limite par adresse IP du visiteur. */
export async function limitByIp(name: LimitName): Promise<boolean> {
  return isLimited(name, await clientIp());
}

export const TOO_MANY = "Trop de tentatives depuis votre connexion. Patientez quelques minutes avant de réessayer.";
