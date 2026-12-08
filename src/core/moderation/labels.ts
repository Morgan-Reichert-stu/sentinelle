/** Motifs de signalement d'une fiche (partagés avec les formulaires côté navigateur). */
export const REPORT_REASONS = ["usurpation", "fausses_informations", "fraude", "contenu_inapproprie", "autre"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REASON_LABELS: Record<ReportReason, string> = {
  usurpation: "Usurpation d'identité",
  fausses_informations: "Informations fausses ou trompeuses",
  fraude: "Fraude ou tentative d'escroquerie",
  contenu_inapproprie: "Contenu inapproprié",
  autre: "Autre motif",
};

/** Explication courte affichée sous chaque motif dans le formulaire. */
export const REASON_HINTS: Record<ReportReason, string> = {
  usurpation: "Cette fiche se fait passer pour une autre entreprise.",
  fausses_informations: "Nom, adresse, domaine ou activité ne correspondent pas à la réalité.",
  fraude: "Vous avez reçu une demande de paiement ou de coordonnées suspecte de sa part.",
  contenu_inapproprie: "Texte ou image choquant, injurieux ou hors de propos.",
  autre: "Précisez dans le détail.",
};

export type Severity = "low" | "medium" | "high";
export const REASON_SEVERITY: Record<ReportReason, Severity> = {
  usurpation: "high",
  fraude: "high",
  fausses_informations: "medium",
  contenu_inapproprie: "medium",
  autre: "low",
};

const RANK: Record<Severity, number> = { low: 1, medium: 2, high: 3 };
export const maxSeverity = (a: Severity, b: Severity): Severity => (RANK[a] >= RANK[b] ? a : b);

