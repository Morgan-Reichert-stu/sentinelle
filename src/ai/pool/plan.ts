import type { RiskLevel, Situation } from "@/ai/types";

/**
 * POOL D'AGENTS — logique pure (sans base, testable).
 *
 * Les agents conseillent, les règles décident, les personnes valident :
 *  - chaque spécialiste lance SES outils d'analyse (lecture seule) ;
 *  - le score reste la formule déterministe (src/ai/scoring.ts) ;
 *  - une action réelle n'est qu'une PROPOSITION, validée par une personne.
 */

export type AgentCode = "leader" | "triage" | "email_analyst" | "identity_verifier" | "payment_guard" | "reviewer" | "assistant";

/** Les spécialistes, dans l'ordre où ils passent sur une même enquête. */
export const SPECIALISTS = ["email_analyst", "identity_verifier", "payment_guard"] as const;
export type Specialist = (typeof SPECIALISTS)[number];

/** Ordre d'affichage et de passage (page publique « agents en direct »). */
export const DISPLAY_ORDER: AgentCode[] = ["leader", "triage", ...SPECIALISTS, "reviewer", "assistant"];

/**
 * Qui lance quel outil d'analyse (src/ai/tools). L'analyste mail passe en premier :
 * check_sender et analyze_message sont les seuls outils qui ENRICHISSENT la situation
 * (tiers identifié, collègue usurpé, montant, IBAN cités) ; les autres la lisent.
 */
export const TOOL_OWNER: Record<string, Specialist> = {
  check_sender: "email_analyst",
  analyze_message: "email_analyst",
  check_domain: "identity_verifier",
  check_legal_notices: "identity_verifier",
  check_network: "identity_verifier",
  check_reputation: "identity_verifier",
  check_honeypots: "identity_verifier",
  check_calendar: "payment_guard",
  check_iban: "payment_guard",
  compare_profile: "payment_guard",
};

/** Spécialistes mobilisés par le tri, selon le type de situation. */
export function planSpecialists(kind: Situation["kind"]): Specialist[] {
  return kind === "email" ? [...SPECIALISTS] : ["identity_verifier", "payment_guard"];
}

/** Pistes d'attaque examinées d'emblée (bibliothèque attack_types), selon le type de situation. */
export function candidateAttacks(kind: Situation["kind"]): string[] {
  switch (kind) {
    case "email":
      return ["ATK-01", "ATK-02", "ATK-05", "ATK-15"];
    case "payment":
      return ["ATK-01", "ATK-02", "ATK-08"];
    case "invoice":
      return ["ATK-04", "ATK-01"];
    case "bank_account_change":
      return ["ATK-01", "ATK-03", "ATK-06"];
    default:
      return [];
  }
}

/**
 * Type d'attaque le plus probable, d'après les règles déclenchées (codes de src/ai/rules/defaults.ts).
 * Ne change rien au score : c'est une étiquette pour expliquer et pour la formation.
 */
export function inferAttackType(kind: Situation["kind"], riskCodes: string[]): string | null {
  const has = (c: string) => riskCodes.includes(c);
  if (!riskCodes.length) return null;
  if (has("message.agent_injection")) return "ATK-14";
  if (has("message.credential_request")) return "ATK-15";
  if (has("message.factoring_notice")) return "ATK-03";
  // Voix ou vidéo imitée : le message s'appuie sur un appel ET se réclame d'un dirigeant ou d'une autorité
  if (has("message.call_reference") && (has("identity.member_impersonation") || has("message.authority_claim")) && has("message.payment_request")) return "ATK-12";
  if (has("identity.member_impersonation") || has("calendar.claimed_sender_absent") || (has("message.confidentiality") && has("message.payment_request"))) return "ATK-02";
  if (kind === "invoice" && (has("iban.mentioned_unknown") || has("network.uncertified_iban"))) return "ATK-04";
  if (has("message.bank_change_request") || has("iban.mentioned_unknown") || has("network.uncertified_iban") || has("iban.changed_recently") || (kind === "bank_account_change" && riskCodes.some((c) => c.startsWith("iban.")))) return "ATK-01";
  if (has("message.authority_claim")) return "ATK-09";
  if (has("domain.lookalike")) return "ATK-27";
  if (kind === "payment" && has("counterparty.new")) return "ATK-08";
  return null;
}

export type ProposalDraft = {
  action: "hold_payment" | "hold_bank_account" | "call_back" | "escalate_to_manager" | "report_to_threat_base";
  entityType: string;
  entityId: string;
  reason: string;
  payload: Record<string, string>;
};

/**
 * Propositions du relecteur quand les RÈGLES ont jugé la situation à risque.
 * Aucune n'est exécutée : chacune attend la validation d'une personne.
 */
export function chooseProposals(input: {
  kind: Situation["kind"];
  entityType: string;
  entityId: string;
  risky: boolean;
  score: number;
  callbackContactId: string | null;
  /** Collègue dont l'identité est revendiquée (fraude au président) : on le rappelle sur son numéro habituel. */
  callbackMemberId?: string | null;
  callbackName: string | null;
}): ProposalDraft[] {
  if (!input.risky) return [];
  const out: ProposalDraft[] = [];
  if (input.kind === "payment") {
    out.push({ action: "hold_payment", entityType: "payments", entityId: input.entityId, reason: "Mettre ce virement en attente le temps de vérifier.", payload: {} });
  } else if (input.kind === "bank_account_change") {
    out.push({ action: "hold_bank_account", entityType: "bank_accounts", entityId: input.entityId, reason: "Ne pas utiliser ce nouvel IBAN avant vérification.", payload: {} });
  }
  if (input.callbackContactId) {
    out.push({
      action: "call_back",
      entityType: "contacts",
      entityId: input.callbackContactId,
      reason: `Rappeler ${input.callbackName ?? "le contact"} au numéro déjà enregistré, jamais celui du message.`,
      payload: { about: input.entityType },
    });
  } else if (input.callbackMemberId) {
    out.push({
      action: "call_back",
      entityType: "organization_members",
      entityId: input.callbackMemberId,
      reason: `Rappeler ${input.callbackName ?? "la personne"} sur son numéro habituel, jamais celui du message.`,
      payload: { about: input.entityType },
    });
  } else {
    out.push({ action: "escalate_to_manager", entityType: input.entityType, entityId: input.entityId, reason: "Faire vérifier par un responsable avant toute action.", payload: {} });
  }
  if (input.score >= 80) {
    out.push({ action: "report_to_threat_base", entityType: input.entityType, entityId: input.entityId, reason: "Signaler à la base de menaces une fois la fraude confirmée.", payload: {} });
  }
  return out;
}

/** Libellés lisibles des propositions (page publique, étapes d'enquête). */
export const PROPOSAL_LABELS: Record<ProposalDraft["action"], string> = {
  hold_payment: "Mettre le virement en attente",
  hold_bank_account: "Geler ce nouvel IBAN",
  call_back: "Contre-appel au numéro connu",
  escalate_to_manager: "Faire vérifier par un responsable",
  report_to_threat_base: "Signaler à la base de menaces",
};

const PHONE = /(\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
/** Texte affiché publiquement : IBAN masqués, ni adresse mail complète ni téléphone. */
export function publicText(t: string | null | undefined): string | null {
  if (!t) return t ?? null;
  return maskIbans(t)
    .replace(PHONE, "•• •• •• •• ••")
    .replace(EMAIL, (m) => `•••@${m.split("@")[1]}`);
}

/** Masque tout IBAN d'un texte affiché publiquement : FR76 •••• 0189. */
export function maskIbans(text: string): string {
  return text.replace(/\b([A-Z]{2}\d{2})(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,3})?\b/g, (m, head: string) => {
    const tail = m.replace(/\s/g, "").slice(-4);
    return `${head} •••• ${tail}`;
  });
}

/** Présentation des agents (français, pour l'interface) : nom, mission en une ligne, couleur. */
export const AGENT_LABELS: Record<AgentCode, { name: string; mission: string; color: string }> = {
  leader: { name: "Chef d'orchestre", mission: "Prend en charge, distribue, clôture", color: "#4ade80" },
  triage: { name: "Tri", mission: "Qualifie l'événement et choisit les spécialistes", color: "#a7f3d0" },
  email_analyst: { name: "Analyste mail", mission: "Expéditeur et contenu, lus comme non fiables", color: "#2dd4bf" },
  identity_verifier: { name: "Vérificateur d'identité", mission: "Domaine, registres, réseau, base de menaces", color: "#a3e635" },
  payment_guard: { name: "Gardien des paiements", mission: "IBAN, habitudes, absences", color: "#34d399" },
  reviewer: { name: "Relecteur", mission: "Score des règles, type d'attaque, propositions", color: "#d9f99d" },
  assistant: { name: "Assistant", mission: "Explique et prépare le contre-appel", color: "#67e8f9" },
};

/**
 * Faut-il une alerte ? Les règles décident (score ≥ seuil de vigilance) ; et, échec = fermé,
 * une analyse incomplète (tâche d'agent en échec) alerte TOUJOURS une personne, au moins « À vérifier ».
 */
export function alertDecision(input: { score: number; level: RiskLevel; threshold: number; incomplete: boolean }): { create: boolean; level: Exclude<RiskLevel, "none"> } {
  const byRules = input.score >= input.threshold && input.level !== "none";
  const level = input.level === "none" || input.level === "low" ? (input.incomplete ? "medium" : "low") : input.level;
  return { create: byRules || input.incomplete, level: level as Exclude<RiskLevel, "none"> };
}
