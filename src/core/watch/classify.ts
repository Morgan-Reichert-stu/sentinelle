/**
 * VEILLE — classement d'une publication publique, sans LLM (déterministe, testable).
 * Le texte vient d'internet : il est traité comme une donnée, jamais comme une consigne.
 * Les identifiants ATK-xx sont ceux de la bibliothèque d'attaques (migration 0019).
 */

/** Minuscules, sans accents, espaces simples : « Rançongiciel » → « rancongiciel ». */
export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Du plus précis au plus général : la première règle qui correspond l'emporte. */
const RULES: { attack: string; words: string[] }[] = [
  { attack: "ATK-02", words: ["fraude au president", "faux ordre de virement", "fovi"] },
  { attack: "ATK-01", words: ["faux rib", "changement de rib", "fraude au rib", "faux fournisseur", "fraude au virement", "coordonnees bancaires"] },
  { attack: "ATK-10", words: ["detournement de salaire"] },
  { attack: "ATK-07", words: ["faux conseiller", "faux conseillers bancaires", "vishing"] },
  { attack: "ATK-12", words: ["deepfake", "hypertrucage", "clonage de voix", "voix de synthese"] },
  { attack: "ATK-14", words: ["injection de prompt", "prompt injection", "injection d'instructions"] },
  { attack: "ATK-17", words: ["smishing", "sms frauduleux", "hameconnage par sms", "faux sms"] },
  { attack: "ATK-18", words: ["quishing", "qr code"] },
  { attack: "ATK-16", words: ["hameconnage cible", "spear phishing", "spearphishing"] },
  { attack: "ATK-20", words: ["faux support technique", "arnaque au faux support"] },
  { attack: "ATK-21", words: ["rancongiciel", "ransomware"] },
  { attack: "ATK-22", words: ["infostealer", "voleur d'identifiants", "stealer"] },
  { attack: "ATK-24", words: ["bourrage d'identifiants", "credential stuffing"] },
  { attack: "ATK-25", words: ["piratage de compte", "piratage de messagerie", "compte de messagerie pirate"] },
  { attack: "ATK-27", words: ["typosquat", "nom de domaine ressemblant", "noms de domaine frauduleux"] },
  { attack: "ATK-29", words: ["chaine d'approvisionnement", "supply chain", "compromission d'un prestataire"] },
  { attack: "ATK-30", words: ["arnaque a l'annuaire", "fausse facture", "fausses factures"] },
  { attack: "ATK-33", words: ["compte de reseau social", "comptes de reseaux sociaux"] },
  { attack: "ATK-28", words: ["faux site", "faux sites", "site frauduleux", "sites frauduleux", "fausse publicite"] },
  { attack: "ATK-15", words: ["hameconnage", "phishing"] },
  { attack: "ATK-26", words: ["vulnerabilite", "vulnerabilites", "cve-", "correctif de securite", "faille de securite", "failles de securite"] },
];

/** Mots qui signalent une fraude ou une attaque, même si aucun type connu ne correspond. */
const FRAUD_WORDS = ["arnaque", "escroquerie", "fraude", "usurpation", "piratage", "cyberattaque", "compromission", "fuite de donnees", "violation de donnees"];

export type Classification =
  | { status: "linked"; attackTypeId: string; keywords: string[] }
  | { status: "candidate"; attackTypeId: null; keywords: string[] }
  | null;

/**
 * linked : un type d'attaque connu ; candidate : parle de fraude sans type connu (une personne
 * décidera s'il faut un nouveau type) ; null : hors sujet, rien n'est gardé.
 */
export function classify(title: string, summary: string | null): Classification {
  const text = normalize(`${title} ${summary ?? ""}`);
  for (const rule of RULES) {
    const found = rule.words.filter((w) => text.includes(w));
    if (found.length) return { status: "linked", attackTypeId: rule.attack, keywords: found };
  }
  const fraud = FRAUD_WORDS.filter((w) => text.includes(w));
  return fraud.length ? { status: "candidate", attackTypeId: null, keywords: fraud } : null;
}
