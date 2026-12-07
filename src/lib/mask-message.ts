/**
 * Texte libre écrit par un tiers (ex. message d'invitation) affiché sur une page publique :
 * on masque tout ce qui pourrait servir à une fraude (IBAN, liens, adresses mail, numéros de téléphone).
 * Sentinelle ne peut pas les vérifier : mieux vaut ne pas les montrer du tout.
 */
const MASK = "[masqué]";

const PATTERNS: RegExp[] = [
  // IBAN (avec ou sans espaces)
  /\b[A-Z]{2}\d{2}(?:[  ]?[A-Z0-9]){10,30}\b/gi,
  // Liens avec protocole ou « www. »
  /\b(?:https?:\/\/|ftp:\/\/|www\.)\S+/gi,
  // Adresses mail
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
  // Noms de domaine nus (exemple.fr, paiement.exemple.com/chemin) : extensions courantes, pour ne pas masquer « M.Dupont »
  /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:fr|com|net|org|eu|io|co|biz|info|be|ch|lu|de|es|it|uk|nl|pt|app|dev|xyz|online|site|shop|store|pro|tech|cloud|me|ly|to|gl|link|click|top|live|page|website|email|support|bank|finance)\b(?:\/[^\s]*[^\s.,;:!?)])?/gi,
  // Numéros de téléphone (français ou international, avec séparateurs)
  /(?:\+|\b00|\b0)\d(?:[  .\-()]{0,2}\d){7,13}/g,
];

export function maskSensitive(text: string): string {
  let out = text;
  for (const re of PATTERNS) out = out.replace(re, MASK);
  return out;
}
