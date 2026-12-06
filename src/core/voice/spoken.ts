/**
 * VOIX — passage écrit ↔ oral. Logique pure (testable).
 */

/** Ce que dit la personne (reconnaissance vocale) → texte compris par l'assistant. */
export function fromSpeech(raw: string, digits?: string | null) {
  if (digits === "1") return "qu'est-ce qui m'attend";
  if (digits === "2") return "j'ai déjà fait le virement, que faire";
  if (digits === "3") return "notre score de résilience";
  let t = (raw ?? "").trim();
  // « F R 76 30 06 … » → « FR76 3006 … » : lettres épelées et chiffres dictés par groupes
  t = t.replace(/\b([a-z])\s+([a-z])\s*(?=\d)/gi, (_, a: string, b: string) => (a + b).toUpperCase());
  t = t.replace(/(\d)\s+(?=\d)/g, "$1");
  // « arobase », « point » dictés
  t = t.replace(/\s*arobase\s*/gi, "@").replace(/(@[^\s]*?)\s+point\s+/gi, "$1.");
  return t;
}

/** Réponse écrite → texte à lire : sans émoticônes ni puces, numéros et IBAN lus par groupes. */
export function toSpeech(text: string) {
  return text
    .replace(/[☀-➿\u{1F300}-\u{1FAFF}️]/gu, "")
    .replace(/^[•\-]\s*/gm, "")
    .replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]){10,30}\b/g, (m) => m.replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim())
    .replace(/(?<![\dA-Z])(?:\+33|0)(\d)(\d{2})(\d{2})(\d{2})(\d{2})(?!\d)/g, "0$1 $2 $3 $4 $5")
    .replace(/«\s*|\s*»/g, "")
    .replace(/\n+/g, ". ")
    .replace(/\.\s*\./g, ".")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, 1200);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const say = (text: string, voice: string) => `<Say language="fr-FR" voice="${esc(voice)}">${esc(text)}</Say>`;

export function gather(action: string, prompt: string, voice: string) {
  return `<Gather input="speech dtmf" language="fr-FR" speechTimeout="auto" numDigits="1" timeout="6" action="${esc(action)}" method="POST">${say(prompt, voice)}</Gather>`;
}

export const response = (...parts: string[]) => `<?xml version="1.0" encoding="UTF-8"?><Response>${parts.join("")}</Response>`;

/** Message d'un appel d'alerte : jamais de montant, d'IBAN ni de nom de tiers (la ligne peut être écoutée). */
export function alertCallText(level: string) {
  return `Bonjour, ici Sentinelle. Une alerte de risque ${level === "critical" ? "critique" : "élevé"} vient d'être détectée dans votre entreprise. Ouvrez l'application Sentinelle, rubrique À traiter, avant tout paiement. Ce message ne vous demandera jamais d'information ni de code.`;
}
