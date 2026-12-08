import "server-only";
import { staffDb } from "./db";

/**
 * OPÉRATIONS SUR LE RÉSEAU (console d'équipe, migration 0037) : fusion de doublons, transfert d'un espace,
 * historique des niveaux, verrou de la fiche publique. Lecture seulement ici ; les écritures passent par les
 * actions de la console (src/app/(staff)/admin/_actions/ops.ts) et les fonctions SQL transactionnelles
 * staff_merge_organizations / staff_transfer_organization. À n'appeler qu'après requireStaff().
 */

/** Libellés lisibles des tables reprises lors d'une fusion (les autres gardent leur nom technique). */
export const MERGE_TABLE_LABELS: Record<string, string> = {
  organization_members: "Membres",
  counterparties: "Partenaires (fournisseurs, clients)",
  contacts: "Contacts de confiance",
  bank_accounts: "Comptes bancaires des tiers",
  alerts: "Alertes",
  alert_recipients: "Destinataires d'alertes",
  alert_routes: "Routage des alertes",
  investigations: "Analyses",
  investigation_steps: "Étapes d'analyse",
  events: "Événements",
  audit_logs: "Journal d'audit",
  emails: "Mails analysés",
  invoices: "Factures",
  invoice_sequences: "Numérotation des factures",
  payments: "Paiements",
  bank_transactions: "Opérations bancaires",
  calendar_events: "Agenda",
  rules: "Règles personnalisées",
  behavior_profiles: "Habitudes apprises",
  org_channels: "Canaux certifiés (domaine, IBAN, contacts)",
  org_relationships: "Liens client ⇄ fournisseur",
  partner_portfolios: "Portefeuilles partenaires",
  org_sanctions: "Sanctions",
  moderation_flags: "Signalements de modération",
  org_notifications: "Notifications",
  integrations: "Connecteurs",
  external_refs: "Identifiants externes",
  api_keys: "Clés d'API",
  domain_watch: "Domaines surveillés",
  certified_changes: "Changements de RIB certifiés",
  certified_change_receipts: "Réceptions de changements certifiés",
  network_invitations: "Invitations",
  verification_requests: "Demandes de confirmation",
  reputation_reports: "Signalements à la base de menaces",
  reputation_disputes: "Contestations",
  training_completions: "Formations suivies",
  consent_records: "Preuves de consentement",
  support_tickets: "Tickets d'assistance",
  org_level_history: "Historique des niveaux",
  privacy_requests: "Demandes RGPD",
};

export const tableLabel = (t: string) => MERGE_TABLE_LABELS[t.replace(/^public\./, "")] ?? t.replace(/^public\./, "");

export type MergePreviewRow = { table_name: string; column_name: string; row_count: number };

/** Ce qui serait repris de la fiche absorbée (nombre de lignes par table). */
export async function mergePreview(mergedId: string): Promise<{ rows: MergePreviewRow[]; error: string | null }> {
  const { data, error } = await staffDb().rpc("staff_merge_preview", { p_merged: mergedId });
  return { rows: ((data ?? []) as MergePreviewRow[]).map((r) => ({ ...r, row_count: Number(r.row_count) })), error: error?.message ?? null };
}

export type OrgLite = { id: string; name: string; siren: string | null; kind: string; certification_level: number; created_at: string; public_locked?: boolean; slug?: string | null };

/** Fiche réduite (pour les aperçus) ; null si introuvable. */
export async function orgLite(id: string): Promise<OrgLite | null> {
  const { data } = await staffDb().from("organizations").select("id, name, siren, kind, certification_level, created_at, slug").eq("id", id).maybeSingle();
  return (data as OrgLite | null) ?? null;
}

export type LevelHistoryRow = {
  id: number; organization_id: string; from_level: number | null; to_level: number; reason: string | null;
  changed_by: string | null; changed_by_kind: "user" | "staff" | "system"; changed_at: string; org_name?: string;
};

/** Historique des niveaux, du plus récent au plus ancien (une ligne de plus pour savoir s'il y a une suite). */
export async function levelHistory(opts: { orgId?: string | null; from: number; to: number }) {
  const db = staffDb();
  let q = db.from("org_level_history").select("id, organization_id, from_level, to_level, reason, changed_by, changed_by_kind, changed_at").order("changed_at", { ascending: false }).range(opts.from, opts.to);
  if (opts.orgId) q = q.eq("organization_id", opts.orgId);
  const { data, error } = await q;
  const rows = (data ?? []) as LevelHistoryRow[];
  const ids = [...new Set(rows.map((r) => r.organization_id))];
  if (ids.length) {
    const { data: orgs } = await db.from("organizations").select("id, name").in("id", ids);
    const names = new Map(((orgs ?? []) as { id: string; name: string }[]).map((o) => [o.id, o.name]));
    for (const r of rows) r.org_name = names.get(r.organization_id) ?? "Fiche supprimée";
  }
  return { rows, error: error?.message ?? null };
}

export const CHANGED_BY_LABELS: Record<string, string> = { user: "Utilisateur", staff: "Équipe Sentinelle", system: "Recalcul automatique" };

/** Verrou de la fiche publique (colonne absente tant que la migration 0037 n'est pas appliquée : non verrouillée). */
export async function publicLock(orgId: string): Promise<{ locked: boolean; reason: string | null; at: string | null }> {
  const { data, error } = await staffDb().from("organizations").select("public_locked, public_locked_reason, public_locked_at").eq("id", orgId).maybeSingle();
  if (error || !data) return { locked: false, reason: null, at: null };
  const d = data as { public_locked: boolean; public_locked_reason: string | null; public_locked_at: string | null };
  return { locked: !!d.public_locked, reason: d.public_locked_reason, at: d.public_locked_at };
}
