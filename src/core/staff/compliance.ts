import "server-only";
import { createHash } from "node:crypto";
import { staffDb } from "./db";

/**
 * CONFORMITÉ (console d'équipe, migration 0037) : demandes RGPD, export des données d'une personne,
 * effacement d'un compte, exports légaux des journaux. À n'appeler qu'après requireStaff() / runStaffAction().
 */

export const PRIVACY_KINDS = ["access", "erasure", "rectification", "opposition"] as const;
export type PrivacyKind = (typeof PRIVACY_KINDS)[number];
export const PRIVACY_KIND_LABELS: Record<PrivacyKind, string> = {
  access: "Accès (copie des données)",
  erasure: "Effacement",
  rectification: "Rectification",
  opposition: "Opposition",
};

export const PRIVACY_STATUSES = ["received", "in_progress", "done", "rejected"] as const;
export type PrivacyStatus = (typeof PRIVACY_STATUSES)[number];
export const PRIVACY_STATUS_LABELS: Record<PrivacyStatus, string> = { received: "Reçue", in_progress: "En cours", done: "Traitée", rejected: "Refusée" };

export type PrivacyRequest = {
  id: string; kind: PrivacyKind; requester_email: string; organization_id: string | null; user_id: string | null;
  received_at: string; due_at: string; status: PrivacyStatus; handled_by: string | null; note: string | null; closed_at: string | null;
};

export const isOpen = (r: Pick<PrivacyRequest, "status">) => r.status === "received" || r.status === "in_progress";
export const isLate = (r: Pick<PrivacyRequest, "status" | "due_at">, now = Date.now()) => isOpen(r) && new Date(r.due_at).getTime() < now;

/** Indicateurs : reçues (12 mois), en cours, en retard, délai moyen de traitement (jours). */
export async function privacyStats() {
  const db = staffDb();
  const now = new Date();
  const yearAgo = new Date(now.getTime() - 365 * 86_400_000).toISOString();
  const head = { count: "exact" as const, head: true };
  const [received, open, late, closed] = await Promise.all([
    db.from("privacy_requests").select("id", head).gte("received_at", yearAgo),
    db.from("privacy_requests").select("id", head).in("status", ["received", "in_progress"]),
    db.from("privacy_requests").select("id", head).in("status", ["received", "in_progress"]).lt("due_at", now.toISOString()),
    db.from("privacy_requests").select("received_at, closed_at").in("status", ["done", "rejected"]).gte("received_at", yearAgo).not("closed_at", "is", null).limit(1000),
  ]);
  const durations = ((closed.data ?? []) as { received_at: string; closed_at: string }[]).map((r) => (new Date(r.closed_at).getTime() - new Date(r.received_at).getTime()) / 86_400_000);
  const avgDays = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null;
  return { received: received.count ?? 0, open: open.count ?? 0, late: late.count ?? 0, avgDays, error: received.error?.message ?? null };
}

/** Compte correspondant à une adresse (fonction SQL, sans parcourir toute la liste des comptes). */
export async function userIdByEmail(email: string): Promise<string | null> {
  const { data, error } = await staffDb().rpc("staff_user_id_by_email", { p_email: email });
  if (error || !data) return null;
  return String(data);
}

/**
 * Copie des données d'une personne (droit d'accès, art. 15) : compte, appartenances, appareils, consentements,
 * journaux qui la concernent, tickets, listes. Rien de technique sans intérêt pour elle (empreintes d'appareil).
 */
export async function buildAccessExport(subject: { userId: string | null; email: string }) {
  const db = staffDb();
  const email = subject.email.toLowerCase();
  const uid = subject.userId;
  const section = async <T,>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>) => {
    const { data, error } = await p;
    return error ? { unavailable: true } : (data ?? []);
  };

  let account: Record<string, unknown> | null = null;
  if (uid) {
    const { data } = await db.auth.admin.getUserById(uid);
    const u = data?.user;
    if (u) account = { id: u.id, email: u.email, phone: u.phone || null, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at ?? null, email_confirmed_at: u.email_confirmed_at ?? null, factors: (u.factors ?? []).map((f) => ({ type: f.factor_type, status: f.status, created_at: f.created_at })) };
  }

  const none = Promise.resolve({ data: [], error: null });
  const [profile, memberships, devices, consents, auditLogs, tickets, surveys, waitlist, newsletter] = await Promise.all([
    uid ? section(db.from("profiles").select("full_name, avatar_url, created_at").eq("id", uid)) : none.then(() => []),
    section(
      uid
        ? db.from("organization_members").select("organization_id, full_name, email, phone, job_title, role, is_active, created_at, identity_method, identity_verified_at, phone_verified_at, organizations(name, siren)").or(`user_id.eq.${uid},email.eq.${email}`)
        : db.from("organization_members").select("organization_id, full_name, email, phone, job_title, role, is_active, created_at, organizations(name, siren)").eq("email", email),
    ),
    uid ? section(db.from("user_devices").select("label, ip_prefix, trusted_phone, first_seen_at, last_seen_at, revoked_at").eq("user_id", uid)) : [],
    uid ? section(db.from("consent_records").select("subject, document_version, granted, organization_id, created_at").eq("user_id", uid)) : [],
    uid ? section(db.from("audit_logs").select("organization_id, action, entity_type, created_at").eq("actor_user_id", uid).order("created_at", { ascending: false }).limit(5000)) : [],
    section(
      uid
        ? db.from("support_tickets").select("number, kind, subject, status, created_at, closed_at").or(`requester_user_id.eq.${uid},requester_email.eq.${email}`).is("deleted_at", null)
        : db.from("support_tickets").select("number, kind, subject, status, created_at, closed_at").eq("requester_email", email).is("deleted_at", null),
    ),
    uid ? section(db.from("survey_responses").select("survey_id, answers, created_at").eq("user_id", uid)) : [],
    section(db.from("waitlist_requests").select("siren, company_name, contact_name, email, partner_hint, status, created_at").eq("email", email)),
    section(db.from("newsletter_subscribers").select("email, status, source, created_at, confirmed_at, unsubscribed_at").eq("email", email)),
  ]);

  return {
    generated_at: new Date().toISOString(),
    controller: "Sentinelle",
    subject: { email, user_id: uid },
    note: "Copie des données personnelles détenues par Sentinelle (RGPD, art. 15). Les données propres aux entreprises (alertes, partenaires, factures) relèvent de l'entreprise, responsable de traitement : elles ne figurent pas ici.",
    account,
    profile,
    memberships,
    devices,
    consents,
    activity_log: auditLogs,
    support_tickets: tickets,
    survey_responses: surveys,
    waitlist,
    newsletter,
  };
}

/** Ce que fait l'effacement d'un compte, et ce qui est conservé (affiché avant l'action). */
export const ERASURE_EFFECTS = {
  erased: [
    "Le compte de connexion (adresse, mot de passe, double authentification, sessions).",
    "Les appareils connus et les liens de téléphone de confiance.",
    "Le profil (nom, photo).",
    "Dans chaque entreprise : la fiche du membre est anonymisée (« Ancien membre », téléphone et fonction effacés, accès coupé).",
    "Les inscriptions à la lettre d'information et à la liste d'attente faites avec cette adresse.",
  ],
  kept: [
    "Les preuves d'acceptation des conditions (5 ans après la fermeture du compte : preuve en cas de litige), détachées du compte.",
    "Le journal d'audit des entreprises (12 mois), sans lien vers la personne.",
    "Les factures et données de l'entreprise (obligation comptable de 10 ans) : elles appartiennent à l'entreprise.",
    "Le journal de l'équipe Sentinelle et la trace de cette demande (preuve du traitement).",
  ],
} as const;

/**
 * Efface un compte (droit à l'effacement, art. 17) en s'appuyant sur les mécanismes existants : suppression du compte
 * Auth (anonymisation des membres par trigger, appareils en cascade, consentements détachés), suppression des
 * inscriptions par adresse, puis purge des durées de conservation (purge_expired_personal_data).
 */
export async function eraseAccount(subject: { userId: string | null; email: string }) {
  const db = staffDb();
  const email = subject.email.toLowerCase();
  const done: Record<string, unknown> = {};
  if (subject.userId) {
    const { error } = await db.auth.admin.deleteUser(subject.userId);
    if (error) throw new Error(`Suppression du compte impossible : ${error.message}`);
    done.account = "deleted";
  }
  const [news, wait] = await Promise.all([
    db.from("newsletter_subscribers").delete({ count: "exact" }).eq("email", email),
    db.from("waitlist_requests").delete({ count: "exact" }).eq("email", email),
  ]);
  done.newsletter = news.count ?? 0;
  done.waitlist = wait.count ?? 0;
  const { data: purge } = await db.rpc("purge_expired_personal_data");
  done.retention_purge = purge ?? null;
  return done;
}

// -----------------------------------------------------------------------------
// Exports légaux des journaux
// -----------------------------------------------------------------------------
export const LEGAL_TABLES = ["audit_logs", "staff_audit", "security_events"] as const;
export type LegalTable = (typeof LEGAL_TABLES)[number];
export const LEGAL_TABLE_LABELS: Record<LegalTable, string> = {
  audit_logs: "Audit des entreprises (audit_logs)",
  staff_audit: "Journal de l'équipe Sentinelle (staff_audit)",
  security_events: "Événements de sécurité (security_events)",
};

export const LEGAL_REASONS = ["requisition", "client_request", "litigation", "internal_audit", "other"] as const;
export const LEGAL_REASON_LABELS: Record<(typeof LEGAL_REASONS)[number], string> = {
  requisition: "Réquisition judiciaire",
  client_request: "Demande d'un client",
  litigation: "Litige ou contentieux",
  internal_audit: "Audit interne",
  other: "Autre",
};

export const LEGAL_MAX_ROWS = 50_000;
const PAGE = 1000;

export type LegalScope = { tables: LegalTable[]; from: string; to: string; organizationId: string | null };

const csvCell = (v: unknown) => {
  if (v === null || v === undefined) return "";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  // Neutralise les formules des tableurs (=, +, -, @) et échappe les guillemets
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

type LegalRow = { table: LegalTable; id: string | number; at: string; organization_id: string | null; actor: string | null; action: string; target: string | null; detail: unknown };

async function readAll(table: LegalTable, scope: LegalScope, budget: number): Promise<LegalRow[]> {
  const db = staffDb();
  const out: LegalRow[] = [];
  for (let offset = 0; out.length < budget; offset += PAGE) {
    const end = offset + Math.min(PAGE, budget - out.length) - 1;
    let rows: LegalRow[] = [];
    if (table === "audit_logs") {
      let q = db.from("audit_logs").select("id, created_at, organization_id, actor_user_id, actor_kind, action, entity_type, entity_id, metadata").gte("created_at", scope.from).lt("created_at", scope.to).order("created_at").order("id").range(offset, end);
      if (scope.organizationId) q = q.eq("organization_id", scope.organizationId);
      const { data, error } = await q;
      if (error) throw new Error(`Lecture de audit_logs impossible : ${error.message}`);
      rows = ((data ?? []) as { id: number; created_at: string; organization_id: string; actor_user_id: string | null; actor_kind: string; action: string; entity_type: string | null; entity_id: string | null; metadata: unknown }[]).map((r) => ({
        table, id: r.id, at: r.created_at, organization_id: r.organization_id, actor: r.actor_user_id ?? r.actor_kind, action: r.action,
        target: r.entity_type ? `${r.entity_type}:${r.entity_id ?? ""}` : null, detail: r.metadata,
      }));
    } else if (table === "staff_audit") {
      let q = db.from("staff_audit").select("id, at, staff_user_id, action, target_type, target_id, detail").gte("at", scope.from).lt("at", scope.to).order("at").order("id").range(offset, end);
      if (scope.organizationId) q = q.or(`target_id.eq.${scope.organizationId},detail->>organization_id.eq.${scope.organizationId}`);
      const { data, error } = await q;
      if (error) throw new Error(`Lecture de staff_audit impossible : ${error.message}`);
      rows = ((data ?? []) as { id: number; at: string; staff_user_id: string | null; action: string; target_type: string | null; target_id: string | null; detail: { organization_id?: string } | null }[]).map((r) => ({
        table, id: r.id, at: r.at, organization_id: r.target_type === "organization" ? r.target_id : (r.detail?.organization_id ?? null), actor: r.staff_user_id,
        action: r.action, target: r.target_type ? `${r.target_type}:${r.target_id ?? ""}` : null, detail: r.detail,
      }));
    } else {
      // Événements de sécurité : pas rattachés à une entreprise (empreinte d'IP seulement)
      if (scope.organizationId) return [];
      const { data, error } = await db.from("security_events").select("id, at, ip_hash, kind, path, detail").gte("at", scope.from).lt("at", scope.to).order("at").order("id").range(offset, end);
      if (error) throw new Error(`Lecture de security_events impossible : ${error.message}`);
      rows = ((data ?? []) as { id: number; at: string; ip_hash: string; kind: string; path: string | null; detail: unknown }[]).map((r) => ({
        table, id: r.id, at: r.at, organization_id: null, actor: `ip:${r.ip_hash.slice(0, 16)}`, action: r.kind, target: r.path, detail: r.detail,
      }));
    }
    out.push(...rows);
    if (rows.length < end - offset + 1) break;
  }
  return out;
}

/** Construit le CSV de l'export légal (une ligne par entrée, toutes tables confondues) et son empreinte SHA-256. */
export async function buildLegalCsv(scope: LegalScope): Promise<{ csv: string; rows: number; sha256: string; truncated: boolean }> {
  const all: LegalRow[] = [];
  for (const t of scope.tables) {
    const budget = LEGAL_MAX_ROWS - all.length;
    if (budget <= 0) break;
    all.push(...(await readAll(t, scope, budget)));
  }
  const header = ["table", "id", "date_utc", "organization_id", "auteur", "action", "cible", "detail"];
  const lines = [header.join(","), ...all.map((r) => [r.table, r.id, r.at, r.organization_id, r.actor, r.action, r.target, r.detail].map(csvCell).join(","))];
  const csv = `﻿${lines.join("\r\n")}\r\n`;
  return { csv, rows: all.length, sha256: sha256Hex(csv), truncated: all.length >= LEGAL_MAX_ROWS };
}

export const sha256Hex = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

// -----------------------------------------------------------------------------
// Revue des accès de l'équipe
// -----------------------------------------------------------------------------
export const REVIEW_PERIOD_MONTHS = 3;

export function addMonths(d: Date, months: number): Date {
  const r = new Date(d);
  r.setMonth(r.getMonth() + months);
  return r;
}

/** Préfixes IP saisis (un par ligne ou séparés par des virgules) : chiffres, points, deux-points, hexadécimal. */
export function parseIpPrefixes(raw: string): { prefixes: string[]; invalid: string[] } {
  const items = raw.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const prefixes: string[] = [];
  const invalid: string[] = [];
  for (const i of items) {
    if (/^[0-9a-fA-F.:]{2,45}$/.test(i) && /[.:]/.test(i)) prefixes.push(i.toLowerCase());
    else invalid.push(i);
  }
  return { prefixes: [...new Set(prefixes)], invalid };
}
