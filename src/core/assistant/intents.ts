/**
 * ASSISTANT — compréhension de la question. Logique pure (testable), sans IA :
 * l'assistant fonctionne même sans clé Anthropic.
 */
export type Intent =
  | { kind: "check"; value: string }
  | { kind: "incident" }
  | { kind: "todo" }
  | { kind: "score" }
  | { kind: "traps" }
  | { kind: "howto"; topic: string }
  | { kind: "greeting" }
  | { kind: "context"; query: string };

const IBAN = /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/i;
const EMAIL = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/i;
const PHONE = /(?:\+33|0033|\b0)[1-9](?:[\s.-]?\d{2}){4}\b/;
const DOMAIN = /\b(?:https?:\/\/)?((?:[a-z0-9-]+\.)+(?:fr|com|eu|net|org|io|be|ch|de|lt|co|info|biz))\b/i;

/** Sujets pratiques : mots-clés → réponse « comment faire » (dans la console). */
export const HOWTO: { topic: string; keys: RegExp; text: string; href: string; where: string }[] = [
  { topic: "verify", keys: /v[ée]rifi(er|cation) (un|une|l')?\s*(iban|rib|mail|adresse|num[ée]ro|site)/, text: "Collez l'IBAN, l'adresse, le numéro ou le site ici même, ou dans l'écran « Vérifier » : je vous dis s'il est connu, certifié ou signalé.", href: "/verifier", where: "Vérifier" },
  { topic: "invite", keys: /invit|ajouter (un )?(fournisseur|partenaire|client)/, text: "Ouvrez la fiche du fournisseur dans Partenaires puis « Inviter » : une fois inscrit et certifié, ses changements de RIB vous sont confirmés automatiquement.", href: "/partenaires", where: "Partenaires" },
  { topic: "certify", keys: /certifi|niveau|badge/, text: "La certification se fait en 5 étapes (SIREN, domaine, IBAN par la banque, contacts, dirigeant). Le niveau 4 permet de publier un changement de RIB certifié à vos clients.", href: "/reseau/certification", where: "Mon entreprise > Certification" },
  { topic: "rib", keys: /chang(er|ement) (de |mon |notre )?(rib|iban|banque)/, text: "Pour annoncer votre propre nouveau RIB : Mon entreprise > Certification > étape 3. Il est diffusé à vos clients reliés, qui n'ont plus qu'à le confirmer. Ne l'annoncez jamais par simple mail.", href: "/reseau/certification", where: "Mon entreprise > Certification" },
  { topic: "team", keys: /([ée]quipe|absence|cong[ée]s|plafond|r[ôo]le|destinataire)/, text: "Membres, plafonds de validation, absences et destinataires des alertes se règlent dans Réglages > Équipe. Les absences servent à repérer la fraude au président.", href: "/settings/equipe", where: "Réglages > Équipe" },
  { topic: "training", keys: /form(ation|er)|quiz|apprendre/, text: "Les formations durent quelques minutes et partent de vraies alertes de votre entreprise.", href: "/protection/formations", where: "Protection > Formations" },
  { topic: "rules", keys: /r[èe]gle|seuil|vigilance|sensib/, text: "Le niveau de vigilance (Détendu, Équilibré, Strict) et chaque règle se règlent dans Réglages > Règles de détection.", href: "/rules", where: "Réglages > Règles" },
  { topic: "gmail", keys: /gmail|messagerie|connect(er|eur)|outlook/, text: "Branchez votre messagerie dans Réglages > Connecteurs : Sentinelle lit les mails reçus, en lecture seule, et les analyse.", href: "/connectors", where: "Réglages > Connecteurs" },
];

export function detectIntent(raw: string): Intent {
  const text = raw.trim();
  const t = text.toLowerCase();
  // Urgence d'abord : la personne a peut-être déjà payé ou cliqué
  if (/(j'ai|on a|nous avons|ai d[ée]j[àa])\s+(d[ée]j[àa]\s+)?(pay[ée]|vir[ée]|fait (le|un) virement|cliqu[ée]|donn[ée]|saisi|envoy[ée])|pirat[ée]|arnaqu[ée]|escroqu|victime|fraude en cours/.test(t)) return { kind: "incident" };
  const iban = text.match(IBAN);
  if (iban && iban[0].replace(/\s/g, "").length >= 15) return { kind: "check", value: iban[0] };
  const email = text.match(EMAIL);
  if (email) return { kind: "check", value: email[0].replace(/[.,;:!?]+$/, "") };
  const phone = text.match(PHONE);
  if (phone) return { kind: "check", value: phone[0] };
  const domain = text.match(DOMAIN);
  if (domain && !/sentinelle/i.test(domain[1])) return { kind: "check", value: domain[1] };
  if (/^(bonjour|salut|hello|bonsoir|coucou|aide|help|menu|\?)\W*$/.test(t)) return { kind: "greeting" };
  if (/[àa] traiter|alerte|quoi de neuf|urgent|en attente|qu'est-ce qui (se passe|m'attend)|[àa] faire aujourd/.test(t)) return { kind: "todo" };
  if (/score|r[ée]silience|sommes-nous prot[ée]g|niveau de protection/.test(t)) return { kind: "score" };
  if (/pi[èe]ge|honeypot|leurre/.test(t)) return { kind: "traps" };
  const howto = HOWTO.find((h) => h.keys.test(t));
  if (howto && /comment|o[ùu]|puis-je|je veux|j'aimerais|faut-il/.test(t)) return { kind: "howto", topic: howto.topic };
  return { kind: "context", query: text.slice(0, 200) };
}
