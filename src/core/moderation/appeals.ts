import "server-only";
import { createClient } from "@/lib/supabase/server";
import { staffDb } from "@/core/staff/db";
import { activeSanction, applySanction, liftSanction, type Sanction } from "@/core/staff/sanctions";
import { logStaff, StaffError, type Staff } from "@/core/staff/staff";
import { can, liftPermission, sanctionPermission, SANCTION_KINDS, SANCTION_LABELS, type SanctionKind } from "@/core/staff/permissions";
import { sendMail } from "@/core/security/mailer";
import { audit } from "@/core/audit/log";

/**
 * APPELS DES SANCTIONS.
 * Côté entreprise : le dirigeant ou un administrateur de l'entreprise fait appel de la sanction active
 * (une seule demande en attente à la fois ; un seul appel par sanction).
 * Côté équipe : un administrateur tranche (maintenir, annuler, alléger) — jamais celui qui a posé la sanction
 * (vérifié ici et par un déclencheur en base). Annuler lève la sanction ; alléger la remplace par une plus légère.
 */
export const APPEAL_STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  upheld: "Sanction maintenue",
  overturned: "Sanction annulée",
  partially: "Sanction allégée",
};

export const APPEAL_ROLES = ["owner", "admin"] as const;

const SEVERITY: Record<SanctionKind, number> = { warning: 1, network_restricted: 2, suspended: 3, banned: 4 };

export type Appeal = {
  id: string;
  sanction_id: string;
  organization_id: string;
  requester_user_id: string | null;
  message: string;
  status: "pending" | "upheld" | "overturned" | "partially";
  decided_by: string | null;
  decision_note: string | null;
  decided_at: string | null;
  created_at: string;
};

export type AppealState = {
  /** Personne connectée et membre actif d'une entreprise sanctionnée. */
  sanction: Sanction | null;
  pending: Appeal | null;
  /** Dernier appel tranché de cette sanction (le cas échéant). */
  decided: Appeal | null;
  /** Le rôle de la personne lui permet-il de faire appel ? */
  allowed: boolean;
};

/**
 * Situation de la personne connectée (pages /compte-suspendu, /lecture-seule, Mon entreprise).
 * Lecture serveur (client admin) filtrée par l'entreprise dont la personne est membre active.
 */
export async function appealState(): Promise<(AppealState & { userId: string; organizationId: string; role: string }) | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const db = staffDb();
  const { data: m } = await db
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!m) return null;
  const sanction = await activeSanction(m.organization_id as string);
  const { data: rows } = await db
    .from("sanction_appeals")
    .select("*")
    .eq("organization_id", m.organization_id)
    .order("created_at", { ascending: false })
    .limit(10);
  const list = (rows ?? []) as Appeal[];
  const pending = list.find((a) => a.status === "pending") ?? null;
  const decided = sanction ? (list.find((a) => a.sanction_id === sanction.id && a.status !== "pending") ?? null) : null;
  return {
    userId: user.id,
    organizationId: m.organization_id as string,
    role: m.role as string,
    sanction,
    pending,
    decided,
    allowed: (APPEAL_ROLES as readonly string[]).includes(m.role as string),
  };
}

/** Dépose l'appel (contrôles faits par l'appelant : session, rôle, sanction active). */
export async function fileAppeal(input: { userId: string; organizationId: string; sanctionId: string; message: string }): Promise<"ok" | "pending" | "already"> {
  const db = staffDb();
  const { data: prior } = await db.from("sanction_appeals").select("id, status").eq("sanction_id", input.sanctionId).limit(5);
  if ((prior ?? []).some((a) => a.status === "pending")) return "pending";
  if ((prior ?? []).length) return "already";
  const { data, error } = await db
    .from("sanction_appeals")
    .insert({ sanction_id: input.sanctionId, organization_id: input.organizationId, requester_user_id: input.userId, message: input.message })
    .select("id")
    .single();
  if (error?.code === "23505") return "pending";
  if (error || !data) throw new Error(`appeal: ${error?.message ?? "insert"}`);
  await audit({ organizationId: input.organizationId, action: "sanction.appeal_filed", actorKind: "user", actorUserId: input.userId, entityType: "sanction_appeal", entityId: data.id, metadata: { sanction_id: input.sanctionId } });
  return "ok";
}

export type Decision = { status: "upheld" | "overturned" | "partially"; note: string; lighterKind?: SanctionKind | null; lighterExpiresAt?: string | null };

/** Tranche un appel. Lève une StaffError (message en français) si la décision n'est pas permise. */
export async function decideAppeal(staff: Staff, appealId: string, d: Decision): Promise<string> {
  const db = staffDb();
  const { data: a } = await db.from("sanction_appeals").select("*").eq("id", appealId).maybeSingle();
  if (!a) throw new StaffError("Appel introuvable.");
  const appeal = a as Appeal;
  if (appeal.status !== "pending") throw new StaffError("Cet appel est déjà tranché.");
  const { data: s } = await db.from("org_sanctions").select("*").eq("id", appeal.sanction_id).maybeSingle();
  if (!s) throw new StaffError("Sanction d'origine introuvable.");
  const sanction = s as Sanction;
  if (sanction.created_by && sanction.created_by === staff.userId)
    throw new StaffError("Vous avez posé cette sanction : un autre membre de l'équipe doit trancher l'appel.");
  const active = !sanction.lifted_at && (!sanction.expires_at || new Date(sanction.expires_at) > new Date());

  let effect = "Sanction maintenue.";
  if (d.status === "overturned") {
    if (active) {
      if (!can(staff.role, liftPermission(sanction.kind))) throw new StaffError("Droit insuffisant pour lever cette sanction.");
      await liftSanction(staff, sanction.id, `Appel accueilli : ${d.note}`.slice(0, 500));
    }
    effect = active ? "Sanction levée." : "Sanction déjà terminée : rien à lever.";
  } else if (d.status === "partially") {
    if (!active) throw new StaffError("La sanction n'est plus active : rien à alléger. Choisissez « Maintenir » ou « Annuler ».");
    const kind = d.lighterKind ?? sanction.kind;
    if (!SANCTION_KINDS.includes(kind)) throw new StaffError("Type de sanction inconnu.");
    const newEnd = d.lighterExpiresAt ?? null;
    const lighterKind = SEVERITY[kind] < SEVERITY[sanction.kind];
    const earlierEnd = kind === sanction.kind && !!newEnd && (!sanction.expires_at || new Date(newEnd) < new Date(sanction.expires_at));
    if (!lighterKind && !earlierEnd) throw new StaffError("Alléger : choisissez une sanction moins lourde, ou la même avec une fin plus proche.");
    if (newEnd && new Date(newEnd).getTime() < Date.now() + 60_000) throw new StaffError("La nouvelle date de fin doit être dans le futur.");
    if (!can(staff.role, liftPermission(sanction.kind)) || !can(staff.role, sanctionPermission(kind, false)))
      throw new StaffError("Droit insuffisant pour remplacer cette sanction.");
    await liftSanction(staff, sanction.id, `Appel accueilli en partie : ${d.note}`.slice(0, 500));
    await applySanction(staff, {
      organizationId: sanction.organization_id,
      kind,
      reason: `Sanction allégée après appel. ${sanction.reason}`.slice(0, 2000),
      expiresAt: newEnd ?? (kind === sanction.kind ? sanction.expires_at : null),
    });
    effect = `Sanction remplacée par : ${SANCTION_LABELS[kind].toLowerCase()}.`;
  }

  const { data: updated, error } = await db
    .from("sanction_appeals")
    .update({ status: d.status, decided_by: staff.userId, decision_note: d.note, decided_at: new Date().toISOString() })
    .eq("id", appeal.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error || !updated) throw new StaffError("La décision n'a pas pu être enregistrée (appel déjà tranché ?).");

  await logStaff("appeal.decided", { type: "sanction_appeal", id: appeal.id }, {
    organization_id: appeal.organization_id,
    sanction_id: sanction.id,
    before: { status: "pending", sanction_kind: sanction.kind },
    after: { status: d.status, lighter_kind: d.status === "partially" ? (d.lighterKind ?? sanction.kind) : undefined },
    note: d.note,
  }, staff.userId);
  await audit({ organizationId: appeal.organization_id, action: "sanction.appeal_decided", actorKind: "system", entityType: "sanction_appeal", entityId: appeal.id, metadata: { status: d.status } });

  // Réponse à l'entreprise (sans citer la personne de l'équipe)
  const title = `Votre appel : ${APPEAL_STATUS_LABELS[d.status].toLowerCase()}`;
  const body = `${effect}\nRéponse de l'équipe Sentinelle : ${d.note}`;
  const { error: nErr } = await db.from("org_notifications").insert({ organization_id: appeal.organization_id, kind: "info", title, body, link: null });
  if (nErr) console.error("[appeals] notification impossible", nErr.message);
  if (appeal.requester_user_id) {
    const { data: u } = await db.auth.admin.getUserById(appeal.requester_user_id);
    const to = u?.user?.email;
    if (to) await sendMail({ to, subject: `Sentinelle — ${title}`, text: `Bonjour,\n\nL'équipe Sentinelle a examiné votre appel.\n\n${body}\n\nL'équipe Sentinelle` });
  }
  return `Appel tranché. ${effect}`;
}
