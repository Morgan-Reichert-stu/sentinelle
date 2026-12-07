/**
 * SIREN (9 chiffres, clé de Luhn). Fichier sans `server-only` : utilisable côté
 * client (inscription) comme côté serveur (certification, annuaire, connecteurs).
 */

/** Forme attendue après nettoyage : exactement 9 chiffres. */
export const SIREN_PATTERN = /^\d{9}$/;

/** Retire les espaces (« 552 100 554 » → « 552100554 »). */
export const normalizeSiren = (raw: string) => raw.replace(/\s/g, "");

/** 9 chiffres, sans vérifier la clé de contrôle. */
export const looksLikeSiren = (raw: string | null | undefined): raw is string => typeof raw === "string" && SIREN_PATTERN.test(raw);

/** SIREN : 9 chiffres et clé de Luhn correcte (comme les numéros de carte). */
export function isValidSiren(raw: string): boolean {
  const s = normalizeSiren(raw);
  if (!SIREN_PATTERN.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let d = Number(s[8 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}
