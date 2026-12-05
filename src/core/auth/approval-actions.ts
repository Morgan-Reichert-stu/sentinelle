/**
 * Actions qui demandent une validation sur le téléphone (partagé client / serveur).
 * `field` : le champ du formulaire auquel la validation est liée (on ne peut pas
 * valider un IBAN puis en envoyer un autre).
 */
const maskIban = (v: string) => {
  const s = v.replace(/\s/g, "").toUpperCase();
  return s.length > 8 ? `${s.slice(0, 4)} •••• •••• ${s.slice(-4)}` : s;
};

export const APPROVAL_ACTIONS = {
  "rib.publish": { title: "Publier un nouveau RIB certifié", hint: "Tous vos clients reliés recevront ce nouvel IBAN.", field: "iban", show: maskIban, normalize: (v: string) => v.replace(/\s/g, "").toUpperCase() },
  "iban.add": { title: "Déclarer un IBAN de l'entreprise", hint: "Il deviendra l'IBAN officiel de votre fiche.", field: "iban", show: maskIban, normalize: (v: string) => v.replace(/\s/g, "").toUpperCase() },
  "api_key.create": { title: "Créer une clé d'API", hint: "Elle donne accès aux données de l'entreprise.", field: "name", show: (v: string) => `« ${v.trim()} »`, normalize: (v: string) => v.trim() },
} as const;

export type ApprovalAction = keyof typeof APPROVAL_ACTIONS;
export const isApprovalAction = (a: string): a is ApprovalAction => a in APPROVAL_ACTIONS;

/** Durée de validité d'une demande (doit rester alignée avec la migration 0016). */
export const APPROVAL_TTL_SECONDS = 120;
