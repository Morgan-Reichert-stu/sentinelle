"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { ROLE_RANK, ROLES, type Role } from "@/core/auth/permissions";
import { audit } from "@/core/audit/log";
import { runDemoSirhSync } from "@/core/team/sirh-demo";
import { ALERT_CATEGORIES, type AlertCategory } from "@/core/team/alert-categories";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type TeamState = { error?: string; ok?: string } | undefined;

const PATH = "/settings/equipe";
const optionalUuid = z.preprocess((v) => (v === "" || v == null ? null : v), z.uuid().nullable());
const money = z.coerce.number().min(0, "Le plafond ne peut pas être négatif.").max(100_000_000);

/** On ne peut attribuer qu'un rôle de rang égal ou inférieur au sien (un admin ne crée pas de dirigeant). */
function canAssign(actor: Role, role: Role) {
  return actor === "owner" || ROLE_RANK[role] > ROLE_RANK[actor];
}

/**
 * Les membres ne sont plus modifiables directement par le navigateur (RLS, migration 0027) :
 * les écritures passent par le client système, APRÈS les contrôles ci-dessous, toujours
 * filtrées par l'entreprise de la session.
 */
async function membersOfOrg(orgId: string, ids: (string | null | undefined)[]) {
  const wanted = [...new Set(ids.filter((v): v is string => !!v))];
  if (!wanted.length) return true;
  const { count } = await createAdminClient().from("organization_members").select("id", { count: "exact", head: true }).eq("organization_id", orgId).in("id", wanted);
  return count === wanted.length;
}

/** Le responsable choisi ne doit pas créer de boucle (A -> B -> A). */
async function createsCycle(orgId: string, memberId: string, managerId: string | null) {
  if (!managerId) return false;
  if (managerId === memberId) return true;
  const supabase = await createClient();
  const { data } = await supabase.from("organization_members").select("id, manager_id").eq("organization_id", orgId);
  const parent = new Map((data ?? []).map((m) => [m.id, m.manager_id]));
  let cur: string | null | undefined = managerId;
  for (let i = 0; cur && i < 100; i++) {
    if (cur === memberId) return true;
    cur = parent.get(cur);
  }
  return false;
}

// -----------------------------------------------------------------------------
// Membres
// -----------------------------------------------------------------------------
const memberSchema = z.object({
  fullName: z.string().trim().min(2, "Indiquez le nom complet.").max(120),
  email: z.email("Adresse mail invalide."),
  jobTitle: z.string().trim().max(120).optional(),
  role: z.enum(ROLES),
  managerId: optionalUuid,
  approvalLimit: money,
});

export async function addMember(_: TeamState, form: FormData): Promise<TeamState> {
  const session = await requirePermission("team.manage");
  const parsed = memberSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!canAssign(session.member.role, d.role)) return { error: "Vous ne pouvez pas attribuer un rôle supérieur ou égal au vôtre." };
  if (!(await membersOfOrg(session.organization.id, [d.managerId]))) return { error: "Responsable introuvable dans l'équipe." };
  const { data, error } = await createAdminClient()
    .from("organization_members")
    .insert({
      organization_id: session.organization.id,
      full_name: d.fullName,
      email: d.email.toLowerCase(),
      job_title: d.jobTitle || null,
      role: d.role,
      manager_id: d.managerId,
      approval_limit: d.approvalLimit,
    })
    .select("id")
    .single();
  if (error) return { error: error.code === "23505" ? "Cette adresse fait déjà partie de l'équipe." : "Ajout impossible." };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "team.member_added", entityType: "member", entityId: data.id, metadata: { role: d.role } });
  revalidatePath(PATH);
  const domains = session.organization.emailDomains;
  const external = domains.length && !domains.includes(d.email.split("@")[1]?.toLowerCase());
  return { ok: external ? `${d.fullName} a été ajouté(e). Attention : son adresse n'est pas sur le domaine de l'entreprise.` : `${d.fullName} a été ajouté(e) à l'équipe.` };
}

const updateSchema = z.object({
  id: z.uuid(),
  jobTitle: z.string().trim().max(120).optional(),
  role: z.enum(ROLES),
  managerId: optionalUuid,
  approvalLimit: money,
});

export async function updateMember(_: TeamState, form: FormData): Promise<TeamState> {
  const session = await requirePermission("team.manage");
  const parsed = updateSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const supabase = await createClient();
  const { data: target } = await supabase.from("organization_members").select("id, role, full_name").eq("id", d.id).eq("organization_id", session.organization.id).single();
  if (!target) return { error: "Membre introuvable." };
  const self = target.id === session.member.id;
  if (self && d.role !== target.role) return { error: "Vous ne pouvez pas modifier votre propre rôle." };
  if (!self && !canAssign(session.member.role, target.role as Role)) return { error: "Vous ne pouvez modifier que les membres placés sous vous dans la hiérarchie." };
  if (d.role !== target.role && !canAssign(session.member.role, d.role)) return { error: "Vous ne pouvez pas attribuer un rôle supérieur ou égal au vôtre." };
  if (!(await membersOfOrg(session.organization.id, [d.managerId]))) return { error: "Responsable introuvable dans l'équipe." };
  if (await createsCycle(session.organization.id, d.id, d.managerId)) return { error: "Ce responsable créerait une boucle dans la hiérarchie." };
  const { error } = await createAdminClient()
    .from("organization_members")
    .update({ job_title: d.jobTitle || null, role: d.role, manager_id: d.managerId, approval_limit: d.approvalLimit })
    .eq("id", d.id)
    .eq("organization_id", session.organization.id);
  if (error) return { error: "Mise à jour impossible." };
  await audit({
    organizationId: session.organization.id,
    actorUserId: session.userId,
    action: "team.member_updated",
    entityType: "member",
    entityId: d.id,
    metadata: { role: d.role, previousRole: target.role, approvalLimit: d.approvalLimit },
  });
  revalidatePath(PATH);
  return { ok: `Fiche de ${target.full_name} mise à jour.` };
}

export async function setMemberActive(form: FormData) {
  const session = await requirePermission("team.manage");
  const id = z.uuid().parse(form.get("id"));
  const active = form.get("active") === "true";
  const supabase = await createClient();
  const { data: target } = await supabase.from("organization_members").select("id, role").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!target || target.id === session.member.id) return;
  if (!canAssign(session.member.role, target.role as Role)) return;
  if (!active && target.role === "owner") {
    const { count } = await supabase.from("organization_members").select("id", { count: "exact", head: true }).eq("organization_id", session.organization.id).eq("role", "owner").eq("is_active", true);
    if ((count ?? 0) <= 1) return; // jamais sans dirigeant
  }
  await createAdminClient().from("organization_members").update({ is_active: active }).eq("id", id).eq("organization_id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: active ? "team.member_reactivated" : "team.member_deactivated", entityType: "member", entityId: id });
  revalidatePath(PATH);
}

/**
 * Téléphone perdu : un administrateur supprime la double authentification d'un membre placé sous lui.
 * Toutes ses sessions sont coupées ; il devra se reconnecter (code par mail) puis la réactiver.
 */
export async function resetMemberMfa(form: FormData) {
  const session = await requirePermission("team.manage");
  const id = z.uuid().parse(form.get("id"));
  const supabase = await createClient();
  const { data: target } = await supabase.from("organization_members").select("id, role, user_id").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!target?.user_id || target.id === session.member.id || !canAssign(session.member.role, target.role as Role)) return;
  const admin = createAdminClient();
  const { data } = await admin.auth.admin.mfa.listFactors({ userId: target.user_id });
  for (const f of data?.factors ?? []) await admin.auth.admin.mfa.deleteFactor({ userId: target.user_id, id: f.id });
  const { data: devices } = await admin.from("user_devices").select("id").eq("user_id", target.user_id).is("revoked_at", null);
  const { revokeDevice } = await import("@/core/security/devices");
  for (const d of devices ?? []) await revokeDevice(target.user_id, d.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "team.member_mfa_reset", entityType: "member", entityId: id });
  revalidatePath(PATH);
}

// -----------------------------------------------------------------------------
// Absences et déplacements (utilisés par la détection de fraude au président)
// -----------------------------------------------------------------------------
const absenceSchema = z
  .object({
    memberId: z.uuid("Choisissez un membre."),
    kind: z.enum(["absence", "travel"]),
    title: z.string().trim().min(2, "Donnez un intitulé.").max(200),
    startsOn: z.iso.date("Date de début invalide."),
    endsOn: z.iso.date("Date de fin invalide."),
    location: z.string().trim().max(120).optional(),
    country: z.preprocess((v) => (v === "" ? undefined : typeof v === "string" ? v.toUpperCase() : v), z.string().regex(/^[A-Z]{2}$/, "Pays : code à 2 lettres (ex. IT).").optional()),
  })
  .refine((v) => v.endsOn >= v.startsOn, { message: "La fin doit être après le début.", path: ["endsOn"] });

export async function addAbsence(_: TeamState, form: FormData): Promise<TeamState> {
  const session = await requirePermission("team.manage");
  const parsed = absenceSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!(await membersOfOrg(session.organization.id, [d.memberId]))) return { error: "Membre introuvable." };
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").insert({
    organization_id: session.organization.id,
    member_id: d.memberId,
    kind: d.kind,
    title: d.title,
    starts_at: new Date(`${d.startsOn}T00:00:00`).toISOString(),
    ends_at: new Date(`${d.endsOn}T23:59:00`).toISOString(),
    location: d.location || null,
    country: d.country ?? "FR",
  });
  if (error) return { error: "Enregistrement impossible." };
  revalidatePath(PATH);
  return { ok: d.kind === "travel" ? "Déplacement enregistré." : "Absence enregistrée." };
}

export async function deleteAbsence(form: FormData) {
  const session = await requirePermission("team.manage");
  const id = z.uuid().parse(form.get("id"));
  const supabase = await createClient();
  await supabase.from("calendar_events").delete().eq("id", id).eq("organization_id", session.organization.id).in("kind", ["absence", "travel"]);
  revalidatePath(PATH);
}

// -----------------------------------------------------------------------------
// Destinataires des alertes
// -----------------------------------------------------------------------------
export async function saveAlertRoute(_: TeamState, form: FormData): Promise<TeamState> {
  const session = await requirePermission("team.manage");
  const category = z.enum(ALERT_CATEGORIES.map((c) => c.id) as [AlertCategory, ...AlertCategory[]]).parse(form.get("category"));
  const memberIds = z.array(z.uuid()).parse(form.getAll("memberIds"));
  if (!(await membersOfOrg(session.organization.id, memberIds))) return { error: "Un des membres choisis n'appartient pas à l'équipe." };
  const supabase = await createClient();
  const org = session.organization.id;
  await supabase.from("alert_routes").delete().eq("organization_id", org).eq("category", category);
  if (memberIds.length) {
    const { error } = await supabase.from("alert_routes").insert(memberIds.map((member_id) => ({ organization_id: org, category, member_id })));
    if (error) return { error: "Enregistrement impossible." };
  }
  await audit({ organizationId: org, actorUserId: session.userId, action: "team.alert_route_updated", metadata: { category, members: memberIds.length } });
  revalidatePath(PATH);
  return { ok: memberIds.length ? `Alertes envoyées à ${memberIds.length} personne${memberIds.length > 1 ? "s" : ""}.` : "Alertes envoyées à toute l'équipe concernée." };
}

// -----------------------------------------------------------------------------
// Logiciel RH (démo)
// -----------------------------------------------------------------------------
export async function syncSirh(_: TeamState): Promise<TeamState> {
  const session = await requirePermission("team.manage");
  const domain = session.organization.emailDomains[0] ?? "exemple.fr";
  const r = await runDemoSirhSync(session.organization.id, domain);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "team.sirh_sync", metadata: r });
  revalidatePath(PATH);
  return { ok: `${r.received} événements reçus du logiciel RH : ${r.created} nouveauté${r.created > 1 ? "s" : ""}, ${r.unchanged} fiche${r.unchanged > 1 ? "s" : ""} mise${r.unchanged > 1 ? "s" : ""} à jour ou déjà présente${r.unchanged > 1 ? "s" : ""}.` };
}
