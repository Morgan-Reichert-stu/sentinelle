import "server-only";
import { audit } from "@/core/audit/log";
import { sendMail } from "@/core/security/mailer";
import { PARTNER_KINDS, isPartnerKind } from "@/core/partners/portfolio";
import { env } from "@/lib/env";
import { staffDb } from "./db";
import { logStaff, StaffError, type Staff } from "./staff";

/**
 * AGRÉMENT DES PARTENAIRES (console /admin/partenaires) — vérifié À LA MAIN par l'équipe.
 * Le numéro déclaré (Ordre des experts-comptables, ORIAS, REGAFI) est contrôlé sur le registre officiel
 * public, ouvert dans un nouvel onglet : Sentinelle ne lit pas ces sites automatiquement.
 * Chaque décision : journal de l'équipe (avant / après, motif), journal de l'entreprise, mail au partenaire.
 * Appelé après runStaffAction (droits, limite d'usage, code TOTP frais pour l'approbation).
 */
export type PartnerDecision = "approve" | "reject" | "info";

export type PartnerApplicationRow = {
  id: string;
  name: string;
  siren: string | null;
  kind: string;
  partner_status: string;
  partner_registration: string | null;
  partner_contact_role: string | null;
  partner_applied_at: string | null;
  partner_review_note: string | null;
  partner_reviewed_at: string | null;
  created_at: string;
};

const COLUMNS = "id, name, siren, kind, partner_status, partner_registration, partner_contact_role, partner_applied_at, partner_review_note, partner_reviewed_at, created_at";

export async function partnerApplications() {
  const db = staffDb();
  const [waiting, decided] = await Promise.all([
    db.from("organizations").select(COLUMNS).neq("kind", "company").in("partner_status", ["pending", "info_requested"]).order("partner_applied_at", { ascending: true, nullsFirst: false }).limit(200),
    db.from("organizations").select(COLUMNS).neq("kind", "company").in("partner_status", ["approved", "rejected"]).order("partner_reviewed_at", { ascending: false, nullsFirst: false }).limit(30),
  ]);
  const rows = [...((waiting.data ?? []) as PartnerApplicationRow[]), ...((decided.data ?? []) as PartnerApplicationRow[])];
  // Contact : la personne qui a candidaté (propriétaire de l'espace)
  const ids = rows.map((r) => r.id);
  const { data: owners } = ids.length
    ? await db.from("organization_members").select("organization_id, full_name, email").in("organization_id", ids).eq("role", "owner").eq("is_active", true)
    : { data: [] };
  const contact = new Map(((owners ?? []) as { organization_id: string; full_name: string; email: string }[]).map((o) => [o.organization_id, o]));
  const withContact = (r: PartnerApplicationRow) => ({ ...r, contact: contact.get(r.id) ?? null });
  return {
    waiting: ((waiting.data ?? []) as PartnerApplicationRow[]).map(withContact),
    decided: ((decided.data ?? []) as PartnerApplicationRow[]).map(withContact),
    error: waiting.error?.message ?? decided.error?.message ?? null,
  };
}

const SUBJECT: Record<PartnerDecision, string> = {
  approve: "Votre habilitation est vérifiée : vous pouvez équiper vos clients",
  reject: "Votre demande de partenariat Sentinelle",
  info: "Sentinelle : une précision sur votre demande de partenariat",
};

export async function decidePartnerApplication(staff: Staff, orgId: string, decision: PartnerDecision, note: string): Promise<string> {
  const db = staffDb();
  const { data: before } = await db.from("organizations").select("id, name, kind, partner_status, partner_registration").eq("id", orgId).maybeSingle();
  if (!before || !isPartnerKind(before.kind)) throw new StaffError("Candidature introuvable.");
  if (!["pending", "info_requested"].includes(before.partner_status)) throw new StaffError("Cette candidature a déjà été traitée.");
  if (decision !== "approve" && note.trim().length < 10) throw new StaffError("Écrivez le motif ou la question (10 caractères au moins) : il est envoyé au partenaire.");

  const now = new Date().toISOString();
  const status = decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "info_requested";
  const { data: updated, error } = await db
    .from("organizations")
    .update({
      partner_status: status,
      partner_approved_at: decision === "approve" ? now : null,
      partner_review_note: decision === "approve" ? null : note.trim().slice(0, 1000),
      partner_reviewed_at: now,
      partner_reviewed_by: staff.userId,
    })
    .eq("id", orgId)
    .in("partner_status", ["pending", "info_requested"])
    .select("id");
  if (error || !updated?.length) throw new StaffError("Mise à jour impossible (candidature modifiée entre-temps ?). Rechargez la page.");

  await logStaff(`partner.${decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "info_requested"}`, { type: "organization", id: orgId }, {
    before: { partner_status: before.partner_status },
    after: { partner_status: status },
    note: decision === "approve" ? undefined : note.trim().slice(0, 1000),
  }, staff.userId);
  await audit({ organizationId: orgId, actorKind: "system", action: `partner.application_${status}`, entityType: "organization", entityId: orgId, metadata: { by: "sentinelle_team" } });

  const K = PARTNER_KINDS[before.kind];
  const app = env.APP_URL.replace(/\/$/, "");
  const body =
    decision === "approve"
      ? `Bonjour,\n\nNous avons vérifié votre inscription (${K.registry}, n° ${before.partner_registration ?? "—"}). ${before.name} est désormais partenaire agréé de Sentinelle.\n\nVous pouvez inscrire vos clients depuis votre portefeuille : ${app}/portefeuille\n\nL'équipe Sentinelle`
      : decision === "reject"
        ? `Bonjour,\n\nNous n'avons pas pu valider la demande de partenariat de ${before.name}.\n\nMotif : ${note.trim()}\n\nVous pouvez nous répondre à ce mail si vous pensez qu'il s'agit d'une erreur.\n\nL'équipe Sentinelle`
        : `Bonjour,\n\nPour vérifier la demande de partenariat de ${before.name}, nous avons besoin d'une précision :\n\n« ${note.trim()} »\n\nRépondez depuis votre espace : ${app}/portefeuille\n\nL'équipe Sentinelle`;

  await db.from("org_notifications").insert({
    organization_id: orgId,
    kind: "info",
    title: decision === "approve" ? "Habilitation vérifiée : vous pouvez équiper vos clients" : decision === "reject" ? "Demande de partenariat refusée" : "L'équipe Sentinelle demande une précision",
    body: decision === "approve" ? "Inscrivez vos clients depuis votre portefeuille." : note.trim().slice(0, 500),
    link: "/portefeuille",
  });
  const { data: recipients } = await db.from("organization_members").select("email").eq("organization_id", orgId).eq("is_active", true).in("role", ["owner", "admin"]);
  let sent = 0;
  for (const r of (recipients ?? []) as { email: string }[]) if (await sendMail({ to: r.email, subject: SUBJECT[decision], text: body })) sent++;

  const mailNote = sent ? "Le partenaire est prévenu par mail." : "Le mail n'a pas pu partir : le partenaire le verra dans son espace.";
  return decision === "approve" ? `${before.name} est agréé. ${mailNote}` : decision === "reject" ? `Candidature refusée. ${mailNote}` : `Question envoyée. ${mailNote}`;
}

// -----------------------------------------------------------------------------
// Liste d'attente des entreprises
// -----------------------------------------------------------------------------
export type WaitlistRow = { id: string; siren: string; company_name: string; contact_name: string; email: string; partner_hint: string | null; status: string; created_at: string };

/** Clé de regroupement du partenaire déclaré : « Crédit  Exemple » et « crédit exemple » vont ensemble. */
export const partnerKey = (hint: string | null) =>
  (hint ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export async function waitlist(limit = 2000): Promise<{ rows: WaitlistRow[]; error: string | null }> {
  const { data, error } = await staffDb().from("waitlist_requests").select("id, siren, company_name, contact_name, email, partner_hint, status, created_at").order("created_at", { ascending: false }).limit(limit);
  return { rows: (data ?? []) as WaitlistRow[], error: error?.message ?? null };
}

/** Regroupe les demandes par partenaire déclaré (les plus demandés en premier ; « non précisé » à la fin). */
export function groupByPartner(rows: WaitlistRow[]) {
  const groups = new Map<string, { label: string; rows: WaitlistRow[] }>();
  for (const r of rows) {
    const key = partnerKey(r.partner_hint);
    const g = groups.get(key) ?? { label: key ? r.partner_hint!.trim() : "Partenaire non précisé", rows: [] };
    g.rows.push(r);
    groups.set(key, g);
  }
  return [...groups.entries()].sort(([ka, a], [kb, b]) => Number(!ka) - Number(!kb) || b.rows.length - a.rows.length).map(([key, g]) => ({ key, ...g }));
}

/** Export CSV (séparateur « ; » pour Excel en français). Cellules neutralisées contre l'injection de formules. */
export function waitlistCsv(rows: WaitlistRow[]): string {
  const cell = (v: string | null) => {
    let s = (v ?? "").replace(/\r?\n/g, " ");
    if (/^[=+\-@\t]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const head = ["Partenaire déclaré", "Entreprise", "SIREN", "Contact", "Adresse", "Statut", "Reçue le"];
  const lines = groupByPartner(rows).flatMap((g) =>
    g.rows.map((r) => [g.key ? g.label : "", r.company_name, r.siren, r.contact_name, r.email, r.status, r.created_at.slice(0, 10)].map(cell).join(";")),
  );
  return `﻿${head.map(cell).join(";")}\n${lines.join("\n")}\n`;
}
