// Extension explicite : ce fichier est aussi importé par scripts/demo-crm.ts (Node, sans bundler).
import { ibanWithKey } from "./iban.ts";

/**
 * DÉMO uniquement : IBAN lituanien fictif mais valide (clé calculée), utilisé par
 * les scénarios de fraude simulés (faux RIB, facture modifiée, CRM). Jamais affiché
 * sur le site public.
 */
export function fakeForeignIban(): string {
  const bban = "73300" + String(Math.floor(Math.random() * 1e11)).padStart(11, "0");
  return ibanWithKey("LT", bban);
}
