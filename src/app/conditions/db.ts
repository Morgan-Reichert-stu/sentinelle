import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "@/core/security/client-ip";

/**
 * Client serveur NON typé pour les tables et colonnes de la migration 0026
 * (consent_records, preuves de la lettre, contestations publiques), absentes de
 * `database.types.ts` tant que les types ne sont pas régénérés. Même client admin
 * qu'ailleurs : à n'utiliser que côté serveur, avec des filtres explicites.
 */
export const legalDb = () => createAdminClient() as unknown as SupabaseClient;

/**
 * Limite d'usage par IP, propre à une action publique (table rate_limits, fenêtre fixe).
 * Base indisponible : on bloque (ces actions envoient des mails).
 */
export async function limitedByIp(name: string, max: number, windowSec: number): Promise<boolean> {
  return limited(`${name}:${(await clientIp()).toLowerCase()}`, max, windowSec);
}

/** Même limite, sur une clé libre (ex. une adresse mail). */
export async function limited(key: string, max: number, windowSec: number): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", { p_key: key.toLowerCase(), p_window_seconds: windowSec, p_max: max });
  if (error) {
    console.error("[rate-limit] indisponible", key.split(":")[0], error.message);
    return true;
  }
  return data === true;
}
