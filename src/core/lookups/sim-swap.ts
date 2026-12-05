import "server-only";
import { env } from "@/lib/env";

/**
 * CHANGEMENT DE CARTE SIM RÉCENT (« SIM swap »)
 * Piège classique : le fraudeur fait transférer la ligne d'un contact sur sa propre SIM,
 * puis répond lui-même au « rappel de vérification ». Avant de faire confiance à un numéro
 * mobile, on demande à l'opérateur si la SIM a changé récemment.
 * Production : API des opérateurs (standard CAMARA « SIM Swap », via un agrégateur).
 * Démo : réponses simulées et étiquetées comme telles ; aucun opérateur n'est interrogé.
 */
export type SimCheck =
  | { kind: "landline" }
  | { kind: "recent_swap"; days: number; simulated: boolean }
  | { kind: "no_recent_swap"; simulated: boolean }
  | { kind: "unavailable" };

// Numéros fictifs de la démo dont la SIM a « changé récemment »
const DEMO_SWAPS: Record<string, number> = {
  "+33639982103": 2, // Olivier Marchand (Bureau Plus Fournitures)
  "+33612984410": 1, // numéro donné dans un faux mail
};

export function toE164(raw: string): string | null {
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("00")) d = "+" + d.slice(2);
  if (d.startsWith("0") && d.length === 10) d = "+33" + d.slice(1);
  return /^\+\d{8,15}$/.test(d) ? d : null;
}

export async function simSwapCheck(raw: string | null | undefined): Promise<SimCheck | null> {
  const n = raw ? toE164(raw) : null;
  if (!n) return null;
  // Lignes fixes françaises (01 à 05, 09) : pas de carte SIM
  if (/^\+33[1-59]/.test(n)) return { kind: "landline" };
  if (!env.DEMO_MODE) return { kind: "unavailable" };
  const days = DEMO_SWAPS[n];
  return days != null ? { kind: "recent_swap", days, simulated: true } : { kind: "no_recent_swap", simulated: true };
}

export function simLabel(c: SimCheck): { tone: "ok" | "warn" | "bad" | "neutral"; text: string } {
  switch (c.kind) {
    case "landline":
      return { tone: "neutral", text: "Ligne fixe : pas de carte SIM à détourner." };
    case "recent_swap":
      return { tone: "bad", text: `Attention : la carte SIM de ce numéro a changé il y a ${c.days} jour${c.days > 1 ? "s" : ""}. Quelqu'un a peut-être détourné la ligne : joignez la personne par un autre moyen.${c.simulated ? " (Simulé en démo.)" : ""}` };
    case "no_recent_swap":
      return { tone: "ok", text: `Pas de changement de carte SIM récent sur ce numéro.${c.simulated ? " (Simulé en démo.)" : ""}` };
    default:
      return { tone: "neutral", text: "Contrôle de la carte SIM indisponible." };
  }
}
