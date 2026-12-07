import { z } from "zod";
import { FREE_EMAIL_PROVIDERS } from "@/ai/tools/lib/strings";

/**
 * Adresse mail des comptes (connexion, liste d'attente, partenaires, clients inscrits par un partenaire).
 * Depuis le 8 décembre 2026, les messageries personnelles (Gmail, Orange, Outlook.com…) sont ACCEPTÉES :
 * beaucoup de TPE n'ont pas de domaine à elles. On normalise simplement l'adresse.
 * Le nom `proEmail` est conservé pour ne pas toucher tous les formulaires.
 */
export const proEmail = z
  .email("Adresse mail invalide")
  .transform((e) => e.trim().toLowerCase());

/** Messagerie grand public ? Information seulement (ex. : pas de preuve de domaine possible pour le badge). */
export function isPersonalEmail(email: string) {
  return FREE_EMAIL_PROVIDERS.has(email.split("@")[1]?.toLowerCase() ?? "");
}
