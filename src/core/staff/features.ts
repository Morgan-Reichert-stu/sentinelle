import "server-only";
import { staffDb } from "./db";

/**
 * FONCTIONS ACTIVABLES ET COUPE-CIRCUITS (table feature_flags, réglées dans /admin/fonctions).
 * Lecture mise en cache 30 s par instance de serveur. Base injoignable : tout reste ouvert (sauf la lecture
 * seule générale, qui reste fermée) — un incident de base ne doit pas couper la protection.
 */
export const FEATURE_KEYS = [
  "signup",
  "partner_signup",
  "api_v1",
  "public_check",
  "threat_reports",
  "verification_requests",
  "badge",
  "integrations_webhooks",
  "newsletter",
  "assistant",
  "global_readonly",
] as const;
export type FeatureKey = (typeof FEATURE_KEYS)[number];

export const FEATURE_LABELS: Record<FeatureKey, string> = {
  signup: "Entreprises : liste d'attente et activation par lien partenaire",
  partner_signup: "Candidatures des partenaires",
  api_v1: "API publique (/api/v1)",
  public_check: "Vérification publique (IBAN, mail)",
  threat_reports: "Signalements à la base de menaces",
  verification_requests: "Demandes de confirmation entre entreprises",
  badge: "Badge « Entreprise vérifiée »",
  integrations_webhooks: "Réception des connecteurs (webhooks)",
  newsletter: "Lettre d'information",
  assistant: "Assistant de la console",
  global_readonly: "Lecture seule générale (coupe-circuit)",
};

type Flag = { enabled: boolean; message: string | null };
let cacheAt = 0;
let cached: Map<string, Flag> | null = null;
const TTL = 30_000;

async function load(): Promise<Map<string, Flag> | null> {
  if (cached && Date.now() - cacheAt < TTL) return cached;
  const { data, error } = await staffDb().from("feature_flags").select("key, enabled, message");
  if (error) {
    console.error("[features] lecture impossible", error.message);
    return cached; // dernière valeur connue
  }
  cached = new Map((data ?? []).map((r: { key: string; enabled: boolean; message: string | null }) => [r.key, { enabled: r.enabled, message: r.message }]));
  cacheAt = Date.now();
  return cached;
}

/** Vide le cache local (après une modification dans la console). */
export function resetFeatureCache() {
  cached = null;
  cacheAt = 0;
}

export async function isFeatureEnabled(key: FeatureKey): Promise<boolean> {
  const flags = await load();
  const f = flags?.get(key);
  if (!f) return key !== "global_readonly";
  return f.enabled;
}

/**
 * Garde à placer au début d'une action ou d'une route : renvoie le message à afficher si la fonction est coupée,
 * sinon null. La lecture seule générale coupe aussi toute fonction qui écrit.
 */
export async function featureGuard(key: Exclude<FeatureKey, "global_readonly">, opts: { writes?: boolean } = { writes: true }): Promise<string | null> {
  const flags = await load();
  if (opts.writes !== false) {
    const ro = await readonlyGuard();
    if (ro) return ro;
  }
  const f = flags?.get(key);
  if (!f || f.enabled) return null;
  return f.message || "Cette fonction est momentanément indisponible. Réessayez plus tard.";
}

/** Lecture seule générale : message si elle est activée, sinon null. À placer dans toute action qui écrit. */
export async function readonlyGuard(): Promise<string | null> {
  const flags = await load();
  const f = flags?.get("global_readonly");
  if (!f?.enabled) return null;
  return f.message || "Sentinelle est momentanément en lecture seule. Vos données sont intactes.";
}
