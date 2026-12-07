/** Utilitaires IBAN partagés (finance, import, IA). Sans `server-only` : utilisables côté client. */

export function normalizeIban(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase();
}

/** Reste modulo 97 d'une chaîne alphanumérique (lettres : A = 10 … Z = 35). */
function mod97(s: string): number {
  let remainder = 0;
  for (const ch of s) {
    const digits = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of digits) remainder = (remainder * 10 + Number(d)) % 97;
  }
  return remainder;
}

/** Vérifie la clé de contrôle ISO 13616 (modulo 97). */
export function isValidIban(raw: string): boolean {
  const iban = normalizeIban(raw);
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$/.test(iban)) return false;
  return mod97(iban.slice(4) + iban.slice(0, 4)) === 1;
}

/** Construit un IBAN valide (clé de contrôle calculée) à partir d'un code pays et d'un BBAN. */
export function ibanWithKey(country: string, bban: string): string {
  const cc = country.toUpperCase();
  const b = normalizeIban(bban);
  const check = 98 - mod97(b + cc + "00");
  return `${cc}${String(check).padStart(2, "0")}${b}`;
}

export function ibanCountry(raw: string): string {
  return normalizeIban(raw).slice(0, 2);
}

/**
 * Affichage masqué : FR76 •••• •••• 1234 (jamais l'IBAN complet dans les logs/UI de liste).
 * Une saisie trop courte pour être masquée utilement est rendue telle quelle (normalisée).
 */
export function maskIban(raw: string): string {
  const iban = normalizeIban(raw);
  if (iban.length <= 8) return iban;
  return `${iban.slice(0, 4)} •••• •••• ${iban.slice(-4)}`;
}

export function formatIban(raw: string): string {
  return normalizeIban(raw)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}
