import { z } from "zod";

/**
 * COMMUNAUTÉ : types et libellés partagés entre le serveur et les formulaires (aucun accès aux données ici).
 * Consultations (surveys), notes de version (release_notes), état du service (incidents). Migration 0035.
 */

export type Audience = "all" | "companies" | "partners";
export const AUDIENCE_LABELS: Record<Audience, string> = {
  all: "Tout le monde (entreprises et partenaires)",
  companies: "Les entreprises",
  partners: "Les partenaires (cabinets, assureurs, banques)",
};
export const AUDIENCE_SHORT: Record<Audience, string> = { all: "Tous", companies: "Entreprises", partners: "Partenaires" };
export const AUDIENCES = Object.keys(AUDIENCE_LABELS) as Audience[];

// --- Consultations ------------------------------------------------------------
export type QuestionType = "choice" | "multi" | "rating" | "text";
export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  choice: "Choix unique",
  multi: "Choix multiples",
  rating: "Note de 1 à 5",
  text: "Réponse libre",
};

export const QuestionSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]{4,16}$/),
    type: z.enum(["choice", "multi", "rating", "text"]),
    label: z.string().trim().min(3).max(300),
    options: z.array(z.string().trim().min(1).max(120)).max(12).optional(),
    required: z.boolean(),
  })
  .superRefine((q, ctx) => {
    const needs = q.type === "choice" || q.type === "multi";
    const n = q.options?.length ?? 0;
    if (needs && n < 2) ctx.addIssue({ code: "custom", message: `« ${q.label} » : au moins deux options.` });
    if (needs && new Set(q.options!.map((o) => o.toLowerCase())).size !== n) ctx.addIssue({ code: "custom", message: `« ${q.label} » : options en double.` });
  });
export type Question = z.infer<typeof QuestionSchema>;
export const QuestionsSchema = z.array(QuestionSchema).min(1).max(30);

export type SurveyStatus = "draft" | "open" | "closed";
export const SURVEY_STATUS_LABELS: Record<SurveyStatus, string> = { draft: "Brouillon", open: "Ouverte", closed: "Fermée" };

/** Réponse : identifiant de question → texte, liste d'options, ou note. */
export type Answers = Record<string, string | string[] | number>;

// --- Notes de version -----------------------------------------------------------
export type ReleaseCategory = "nouveau" | "amelioration" | "correction" | "securite";
export const RELEASE_CATEGORY_LABELS: Record<ReleaseCategory, string> = {
  nouveau: "Nouveau",
  amelioration: "Amélioration",
  correction: "Correction",
  securite: "Sécurité",
};

// --- État du service --------------------------------------------------------------
export type IncidentStatus = "investigating" | "identified" | "monitoring" | "resolved";
export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  investigating: "Analyse en cours",
  identified: "Cause identifiée",
  monitoring: "Correctif appliqué, sous surveillance",
  resolved: "Résolu",
};
export type IncidentImpact = "minor" | "major" | "critical";
export const INCIDENT_IMPACT_LABELS: Record<IncidentImpact, string> = {
  minor: "Mineur (ralentissements, une fonction gênée)",
  major: "Majeur (une fonction importante indisponible)",
  critical: "Critique (service indisponible)",
};
export const INCIDENT_IMPACT_SHORT: Record<IncidentImpact, string> = { minor: "Mineur", major: "Majeur", critical: "Critique" };

export type Component = "console" | "api" | "connexion" | "mails" | "badge" | "site";
export const COMPONENT_LABELS: Record<Component, { label: string; hint: string }> = {
  console: { label: "Console", hint: "Espace entreprise et espace partenaire : alertes, partenaires, certification." },
  connexion: { label: "Connexion", hint: "Codes de connexion, double authentification, inscription des partenaires." },
  mails: { label: "Envoi des mails", hint: "Codes de connexion, invitations, demandes de confirmation." },
  api: { label: "API", hint: "API publique (événements, vérifications instantanées)." },
  badge: { label: "Badge « Entreprise vérifiée »", hint: "Badge posé sur les sites des membres et fiches publiques." },
  site: { label: "Site public", hint: "Pages d'information et annuaire public." },
};
export const COMPONENTS = Object.keys(COMPONENT_LABELS) as Component[];
