/**
 * Libellés et constantes des tickets d'assistance, partagés par le serveur et les écrans (aucune donnée, aucun accès).
 */
export const TICKET_KINDS = ["question", "bug", "signalement", "contact"] as const;
export type TicketKind = (typeof TICKET_KINDS)[number];

export const TICKET_STATUSES = ["new", "open", "waiting_customer", "resolved", "closed"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const SHIFT_CHANNELS = ["tickets", "chat", "telephone"] as const;
export type ShiftChannel = (typeof SHIFT_CHANNELS)[number];

type Tone = "slate" | "red" | "amber" | "green" | "blue";

export const KIND_LABEL: Record<TicketKind, string> = {
  question: "Question",
  bug: "Problème technique",
  signalement: "Signalement",
  contact: "Contact (site)",
};

/** Sortes qu'un client peut choisir lui-même dans sa console (le contact vient du site public). */
export const CUSTOMER_KINDS: { value: TicketKind; label: string; hint: string }[] = [
  { value: "question", label: "Une question", hint: "Utilisation de Sentinelle, certification, partenaires, réglages." },
  { value: "bug", label: "Un problème technique", hint: "Une page ne fonctionne pas, un message d'erreur, un affichage incorrect." },
  { value: "signalement", label: "Un signalement", hint: "Une tentative de fraude, une usurpation, un contenu à faire vérifier par l'équipe." },
];

export const STATUS_LABEL: Record<TicketStatus, { label: string; tone: Tone; customer: string }> = {
  new: { label: "Nouveau", tone: "blue", customer: "Reçu" },
  open: { label: "En cours", tone: "amber", customer: "En cours de traitement" },
  waiting_customer: { label: "En attente du client", tone: "slate", customer: "Réponse attendue de votre part" },
  resolved: { label: "Résolu", tone: "green", customer: "Résolu" },
  closed: { label: "Clos", tone: "slate", customer: "Clos" },
};

export const PRIORITY_LABEL: Record<TicketPriority, { label: string; tone: Tone; delay: string }> = {
  low: { label: "Basse", tone: "slate", delay: "7 jours" },
  normal: { label: "Normale", tone: "blue", delay: "72 heures" },
  high: { label: "Haute", tone: "amber", delay: "24 heures" },
  urgent: { label: "Urgente", tone: "red", delay: "4 heures" },
};

/** Délai de traitement par priorité, en heures. */
export const PRIORITY_HOURS: Record<TicketPriority, number> = { urgent: 4, high: 24, normal: 72, low: 168 };

export const CHANNEL_LABEL: Record<ShiftChannel, string> = { tickets: "Tickets", chat: "Messagerie instantanée", telephone: "Téléphone" };

/** Numéro lisible : 123 → « T-000123 ». */
export const ticketRef = (n: number | string) => `T-${String(n).padStart(6, "0")}`;

/** « T-000123 », « t123 », « 123 » → 123 ; sinon null. */
export function parseTicketRef(v: string): number | null {
  const m = v.trim().match(/^(?:t-?)?0*(\d{1,12})$/i);
  return m ? Number(m[1]) : null;
}

export const ATTACHMENT_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "text/plain": "txt",
};
export const ATTACHMENT_MAX = 5 * 1024 * 1024;
export const ATTACHMENT_ACCEPT = ".png,.jpg,.jpeg,.webp,.pdf,.txt,image/png,image/jpeg,image/webp,application/pdf,text/plain";
