import { findPages, type AppPage } from "./pages";

/**
 * ASSISTANT — compréhension de la question (reprise de la branche « agents »).
 * Logique pure, sans IA : l'assistant fonctionne même sans clé Anthropic.
 */
export type Intent =
  | { kind: "incident" }
  | { kind: "check"; value: string }
  | { kind: "greeting" }
  | { kind: "todo" }
  | { kind: "protection" }
  | { kind: "go"; page: AppPage }
  | { kind: "howto"; pages: AppPage[] }
  | { kind: "guide"; topic: string }
  | { kind: "page_help" }
  | { kind: "unknown"; query: string };

const IBAN = /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/i;
const EMAIL = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/i;
const PHONE = /(?:\+33|0033|\b0)[1-9](?:[\s.-]?\d{2}){4}\b/;
const DOMAIN = /\b(?:https?:\/\/)?((?:[a-z0-9-]+\.)+(?:fr|com|eu|net|org|io|be|ch|de|lt|co|info|biz))\b/i;
const GUIDE = /rib|iban chang|pr[ée]sident|patron|directeur|hame[çc]on|phishing|lien|cliqu|fausse facture|facture|conseiller|banque m'appelle|sosie|carte sim|sim|usurp|arnaque|escroquer/;

export function detectIntent(raw: string): Intent {
  const text = raw.trim();
  const t = text.toLowerCase();
  // Urgence d'abord : la personne a peut-être déjà payé ou cliqué
  if (/(j'ai|on a|nous avons|ai d[ée]j[àa])\s+(d[ée]j[àa]\s+)?(pay[ée]|vir[ée]|fait (le|un) virement|cliqu[ée]|donn[ée]|saisi|envoy[ée])|pirat[ée]|arnaqu[ée]|escroqu[ée]|victime|fraude en cours/.test(t)) return { kind: "incident" };
  const iban = text.match(IBAN);
  if (iban && iban[0].replace(/\s/g, "").length >= 15) return { kind: "check", value: iban[0] };
  const email = text.match(EMAIL);
  if (email) return { kind: "check", value: email[0].replace(/[.,;:!?]+$/, "") };
  const phone = text.match(PHONE);
  if (phone) return { kind: "check", value: phone[0] };
  const domain = text.match(DOMAIN);
  if (domain && !/sentinelle/i.test(domain[1])) return { kind: "check", value: domain[1] };
  if (/^(bonjour|salut|hello|bonsoir|coucou|aide|help|menu|\?)\W*$/.test(t)) return { kind: "greeting" };
  if (/(cette|la) page|ici|[àa] quoi (sert|servent)|je suis o[ùu]|que (puis|peux)-je faire ici/.test(t)) return { kind: "page_help" };
  const pages = findPages(t);
  if (pages.length && /^(ouvr|va |vas |aller|emm[èe]ne|affiche|montre|direction|go )/.test(t)) return { kind: "go", page: pages[0] };
  if (/[àa] traiter|quoi de neuf|en attente|qu'est-ce qui (se passe|m'attend)|[àa] faire aujourd|mes alertes|des alertes/.test(t)) return { kind: "todo" };
  if (/score|r[ée]silience|sommes-nous prot[ée]g|niveau de protection|bien prot[ée]g/.test(t)) return { kind: "protection" };
  if (pages.length && /comment|o[ùu]|puis-je|je veux|j'aimerais|faut-il|je voudrais|besoin/.test(t)) return { kind: "howto", pages };
  if (GUIDE.test(t)) return { kind: "guide", topic: text.slice(0, 200) };
  if (pages.length) return { kind: "howto", pages };
  return { kind: "unknown", query: text.slice(0, 200) };
}
