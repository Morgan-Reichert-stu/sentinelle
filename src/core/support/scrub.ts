/**
 * Effacement des données personnelles dans les traces de bug (navigateur ET serveur).
 * Adresses mail, IBAN, numéros de téléphone, suites de 6 chiffres ou plus, identifiants UUID → « [masqué] ».
 * Fonction pure : utilisable des deux côtés.
 */
const MASK = "[masqué]";
const PATTERNS: RegExp[] = [
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, // mails
  /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]){11,30}\b/gi, // IBAN (avec ou sans espaces)
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, // UUID
  /(?:\+|00)\d{1,3}[\s.-]?\(?\d{1,4}\)?(?:[\s.-]?\d{2,4}){2,5}/g, // téléphones internationaux
  /\b0\d(?:[\s.-]?\d{2}){4}\b/g, // téléphones français
  /\d(?:[\s.-]?\d){5,}/g, // 6 chiffres ou plus (SIREN, numéros, codes)
];

export function scrub(value: string, max = 500): string {
  let s = value.slice(0, max * 2);
  for (const re of PATTERNS) s = s.replace(re, MASK);
  return s.slice(0, max);
}

/** Chemin sans paramètres ni fragment, nettoyé. */
export function scrubPath(path: string): string {
  const p = path.split(/[?#]/)[0] ?? "";
  return scrub(p, 200);
}
