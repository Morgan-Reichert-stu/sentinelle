import "server-only";
import { cookies } from "next/headers";

/**
 * Mode démo « Avant / Après » : Sentinelle activé ou non dans le bureau simulé.
 * Quand il est désactivé, les apps tierces s'affichent sans aucune couche de
 * sécurité (le quotidien d'une PME aujourd'hui). L'analyse continue en coulisse.
 */
export const SENTINELLE_COOKIE = "sentinelle_demo";

export async function isSentinelleOn() {
  return (await cookies()).get(SENTINELLE_COOKIE)?.value !== "off";
}
