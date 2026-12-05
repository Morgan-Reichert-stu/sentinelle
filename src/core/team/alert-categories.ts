/** Catégories d'alertes que l'on peut router vers des personnes précises. */
export const ALERT_CATEGORIES = [
  { id: "fake_rib", label: "Faux changement de RIB", hint: "Nouvel IBAN, virement vers un compte inconnu." },
  { id: "ceo_fraud", label: "Fraude au président", hint: "Demande urgente et confidentielle au nom d'un dirigeant." },
  { id: "phishing", label: "Hameçonnage", hint: "Lien ou pièce jointe piégés, faux portail de connexion." },
  { id: "lookalike", label: "Domaines sosies", hint: "Un site imite le domaine de l'entreprise." },
  { id: "partner_request", label: "Demandes des partenaires", hint: "Un client vous demande de confirmer une opération." },
] as const;
export type AlertCategory = (typeof ALERT_CATEGORIES)[number]["id"];
