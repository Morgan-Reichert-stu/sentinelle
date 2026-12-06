import type { Tables } from "@/lib/supabase/database.types";

/** Les 4 dimensions du risque. Risque = f(Nouveauté, Pression, Enjeu) + plancher Réputation. */
export type Dimension = "novelty" | "pressure" | "stakes" | "reputation";
export type RiskLevel = "none" | "low" | "medium" | "high" | "critical";

/**
 * Un SIGNAL est un FAIT observé par un outil ("le domaine a 4 jours").
 * Les outils observent, les RÈGLES jugent (poids, dimension). Séparation stricte.
 */
export type Signal = {
  code: string; // ex. 'domain.young' — doit correspondre à une règle pour peser
  label: string; // texte affiché à l'utilisateur, en français clair
  outcome: "pass" | "info" | "risk";
  detail?: Record<string, unknown>;
};

/** Signal évalué par le moteur de règles. */
export type Finding = Signal & {
  tool: string;
  dimension: Dimension | null;
  weight: number;
};

export type Email = Tables<"emails">;
export type Payment = Tables<"payments">;
export type BankAccount = Tables<"bank_accounts">;
export type Counterparty = Tables<"counterparties">;
export type Contact = Tables<"contacts">;
export type MemberRow = Tables<"organization_members">;

/**
 * SITUATION : représentation unifiée de "ce qui se passe", construite à partir
 * d'un événement. Tous les outils travaillent sur cette forme commune.
 */
export type Situation = {
  kind: "email" | "payment" | "bank_account_change" | "counterparty" | "invoice";
  entityType: string;
  entityId: string;
  title: string;
  occurredAt: Date;
  email?: Email;
  payment?: Payment;
  bankAccount?: BankAccount;
  counterparty?: Counterparty;
  contacts: Contact[];
  /** Membre de l'entreprise dont l'identité est revendiquée (ex. "le PDG") */
  claimedMember?: MemberRow;
  /** Membre à l'origine de l'action (ex. qui prépare le virement) */
  actorMember?: MemberRow;
  amount?: number;
  identifiers: { emails: string[]; domains: string[]; phones: string[]; ibans: string[] };
  /** Rempli par l'outil analyze_message, réutilisable par les suivants */
  messageAnalysis?: MessageAnalysis;
};

export type MessageAnalysis = {
  urgency: boolean;
  confidentiality: boolean;
  bankChangeRequest: boolean;
  paymentRequest: boolean;
  authorityClaim: boolean;
  credentialRequest: boolean;
  /** Texte qui s'adresse à un assistant IA pour le détourner (toujours détecté par règles, jamais par l'IA). */
  agentInjection?: boolean;
  /** Le message s'appuie sur un appel, un message vocal ou une visio qui aurait eu lieu. */
  callReference?: boolean;
  /** Avis de cession de créance ou d'affacturage demandant de payer un nouveau compte. */
  factoringNotice?: boolean;
  claimedSenderName: string | null;
  requestedAmount: number | null;
  mentionedIbans: string[];
  source: "llm" | "heuristic";
};
