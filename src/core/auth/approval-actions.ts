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
  "proposal.release": { title: "Lever un blocage posé par Sentinelle", hint: "Le virement ou l'IBAN signalé à risque ne sera plus bloqué.", field: "proposal_id", show: () => "Blocage demandé par les agents", normalize: (v: string) => v.trim() },
  // Actions par lesquelles une boîte mail compromise pourrait neutraliser la protection.
  "verification.confirm": { title: "Confirmer « C'est bien nous »", hint: "Votre client considérera la demande comme authentique.", field: "requestId", show: () => "Réponse à une demande de vérification", normalize: (v: string) => v.trim() },
  "alert.legit": { title: "Classer une alerte comme légitime", hint: "L'alerte sera close et l'expéditeur ou l'IBAN jugé fiable.", field: "alertId", show: () => "Alerte classée « légitime »", normalize: (v: string) => v.trim() },
  "rib.apply": { title: "Appliquer le nouveau RIB d'un fournisseur", hint: "Les prochains paiements partiront vers ce compte.", field: "receiptId", show: () => "Mise à jour de la fiche fournisseur", normalize: (v: string) => v.trim() },
  "rule.disable": { title: "Désactiver une règle de détection", hint: "Les situations qu'elle repère ne déclencheront plus d'alerte.", field: "code", show: (v: string) => `Règle « ${v.trim()} »`, normalize: (v: string) => v.trim() },
  "vigilance.change": { title: "Changer le niveau de vigilance", hint: "Le seuil à partir duquel une alerte est créée va changer.", field: "level", show: (v: string) => `Niveau « ${v.trim()} »`, normalize: (v: string) => v.trim() },
  "member.update": { title: "Modifier un rôle ou un plafond de validation", hint: "Les droits de cette personne vont changer.", field: "id", show: () => "Fiche d'un membre de l'équipe", normalize: (v: string) => v.trim() },
  "absence.add": { title: "Déclarer une absence ou un déplacement", hint: "Une absence change la détection de la fraude au président et le routage des alertes.", field: "memberId", show: () => "Absence d'un membre de l'équipe", normalize: (v: string) => v.trim() },
  "api_key.create": { title: "Créer une clé d'API", hint: "Elle donne accès aux données de l'entreprise.", field: "name", show: (v: string) => `« ${v.trim()} »`, normalize: (v: string) => v.trim() },
} as const;

export type ApprovalAction = keyof typeof APPROVAL_ACTIONS;
export const isApprovalAction = (a: string): a is ApprovalAction => a in APPROVAL_ACTIONS;

/** Durée de validité d'une demande (doit rester alignée avec la migration 0016). */
export const APPROVAL_TTL_SECONDS = 120;
