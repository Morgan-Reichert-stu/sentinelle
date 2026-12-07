"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runStaffAction, logStaff, staffForReauth, verifyStepUp, StaffError, type StaffActionResult } from "@/core/staff/staff";
import { staffDb, isUuid } from "@/core/staff/db";
import { decidePending, requestPending, setFeatureFlag } from "@/core/staff/four-eyes";
import { FEATURE_KEYS, type FeatureKey } from "@/core/staff/features";
import { assignableRoles, canActOnStaff, STAFF_ROLES, type StaffRole } from "@/core/staff/permissions";
import { ANNOUNCEMENT_TEMPLATES } from "@/core/staff/announcements";
import { audit } from "@/core/audit/log";
import { safeNext } from "@/lib/safe-next";

/** Outils de la console : bugs, sécurité, annonces, fonctions, membres, base de menaces, équipe. */
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// --- Bugs -------------------------------------------------------------------
export async function updateBug(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "bugs.triage" }, async (staff) => {
    const id = str(form, "id");
    const status = str(form, "status");
    const note = str(form, "staff_note").slice(0, 2000);
    if (!isUuid(id) || !["new", "triaged", "fixed", "wontfix"].includes(status)) throw new StaffError("Données invalides.");
    const db = staffDb();
    const { data: before } = await db.from("bug_reports").select("status, staff_note").eq("id", id).maybeSingle();
    if (!before) throw new StaffError("Signalement introuvable.");
    const { error } = await db.from("bug_reports").update({ status, staff_note: note || null }).eq("id", id);
    if (error) throw new StaffError("Mise à jour impossible.");
    await logStaff("bug.updated", { type: "bug_report", id }, { before, after: { status, staff_note: note || null } }, staff.userId);
    revalidatePath("/admin/bugs");
    return "Signalement mis à jour.";
  });
}

// --- Sécurité ---------------------------------------------------------------
export async function liftBan(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "security.unban" }, async (staff) => {
    const ipHash = str(form, "ip_hash");
    if (!/^[0-9a-f]{64}$/.test(ipHash)) throw new StaffError("Bannissement inconnu.");
    const db = staffDb();
    const { data: before } = await db.from("security_bans").select("until, reason, hits").eq("ip_hash", ipHash).maybeSingle();
    if (!before) throw new StaffError("Bannissement introuvable.");
    const { error } = await db.from("security_bans").update({ until: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("ip_hash", ipHash);
    if (error) throw new StaffError("Levée impossible.");
    await logStaff("security.ban_lifted", { type: "security_ban", id: ipHash.slice(0, 16) }, { before, after: { until: "now" } }, staff.userId);
    revalidatePath("/admin/logs");
    return "Bannissement levé (effectif sous une minute : cache des serveurs).";
  });
}

// --- Annonces ---------------------------------------------------------------
const AnnouncementInput = z.object({
  audience: z.string().regex(/^(public|console|partners|org:[0-9a-f-]{36})$/),
  tone: z.enum(["info", "warning", "incident"]),
  title: z.string().min(3).max(140),
  body: z.string().max(2000).optional(),
  starts_at: z.string().optional(),
  ends_at: z.string().optional(),
  template_key: z.string().max(40).optional(),
});

export async function createAnnouncement(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "announcements.manage" }, async (staff) => {
    const p = AnnouncementInput.safeParse({
      audience: str(form, "audience"),
      tone: str(form, "tone"),
      title: str(form, "title"),
      body: str(form, "body") || undefined,
      starts_at: str(form, "starts_at") || undefined,
      ends_at: str(form, "ends_at") || undefined,
      template_key: str(form, "template_key") || undefined,
    });
    if (!p.success) throw new StaffError("Vérifiez l'audience, le ton et le titre (3 à 140 caractères).");
    if (/\[[^\]]+\]/.test(p.data.title + (p.data.body ?? ""))) throw new StaffError("Remplacez les éléments entre crochets du modèle avant de publier.");
    const starts = p.data.starts_at ? new Date(p.data.starts_at) : new Date();
    const ends = p.data.ends_at ? new Date(p.data.ends_at) : null;
    if (Number.isNaN(starts.getTime()) || (ends && (Number.isNaN(ends.getTime()) || ends <= starts))) throw new StaffError("Dates invalides : la fin doit suivre le début.");
    const template = ANNOUNCEMENT_TEMPLATES.some((t) => t.key === p.data.template_key) ? p.data.template_key : null;
    const row = { audience: p.data.audience, tone: p.data.tone, title: p.data.title, body: p.data.body ?? null, starts_at: starts.toISOString(), ends_at: ends?.toISOString() ?? null, created_by: staff.userId, template_key: template };
    const { data, error } = await staffDb().from("announcements").insert(row).select("id").single();
    if (error || !data) throw new StaffError("Publication impossible.");
    await logStaff("announcement.created", { type: "announcement", id: data.id }, { after: row }, staff.userId);
    revalidatePath("/admin/annonces");
    return "Annonce publiée (visible sous 30 secondes).";
  });
}

export async function endAnnouncement(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "announcements.manage" }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Annonce inconnue.");
    const db = staffDb();
    const { data: before } = await db.from("announcements").select("ends_at").eq("id", id).maybeSingle();
    if (!before) throw new StaffError("Annonce introuvable.");
    const now = new Date().toISOString();
    await db.from("announcements").update({ ends_at: now }).eq("id", id);
    await logStaff("announcement.ended", { type: "announcement", id }, { before, after: { ends_at: now } }, staff.userId);
    revalidatePath("/admin/annonces");
    return "Annonce retirée.";
  });
}

// --- Fonctions et coupe-circuits ---------------------------------------------
export async function toggleFeature(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  const key = str(form, "key") as FeatureKey;
  if (!FEATURE_KEYS.includes(key)) return { ok: false, message: "Fonction inconnue." };
  const enabled = str(form, "enabled") === "true";
  const killswitch = key === "global_readonly";
  // Couper une fonction (ou toucher au coupe-circuit) est une action à fort impact : code TOTP frais
  const stepUp = killswitch || !enabled;
  return runStaffAction(form, { permission: killswitch ? "killswitch" : "features.manage", stepUp }, async (staff) => {
    const message = str(form, "message").slice(0, 300) || null;
    if (killswitch && enabled) {
      await requestPending(staff, "feature.global_readonly", { type: "feature", id: key }, { message }, "Activer la lecture seule générale");
      revalidatePath("/admin/fonctions");
      return "Activation demandée : elle attend la validation d'une autre personne de l'équipe (admin ou plus).";
    }
    await setFeatureFlag(staff, key, enabled, message);
    revalidatePath("/admin/fonctions");
    return enabled ? "Fonction réactivée (effective sous 30 secondes)." : "Fonction coupée (effective sous 30 secondes).";
  });
}

export async function decidePendingAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "pending.approve", stepUp: true }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Demande inconnue.");
    const msg = await decidePending(staff, id, str(form, "decision") === "approve");
    revalidatePath("/admin/validations");
    return msg;
  });
}

// --- Membres des entreprises -------------------------------------------------
export async function deactivateMember(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "members.manage", stepUp: true }, async (staff) => {
    const id = str(form, "id");
    const reason = str(form, "reason").slice(0, 500);
    if (!isUuid(id)) throw new StaffError("Membre inconnu.");
    if (reason.length < 5) throw new StaffError("Indiquez le motif.");
    const db = staffDb();
    const { data: m } = await db.from("organization_members").select("organization_id, role, is_active").eq("id", id).maybeSingle();
    if (!m) throw new StaffError("Membre introuvable.");
    if (!m.is_active) throw new StaffError("Ce membre est déjà désactivé.");
    if (m.role === "owner") {
      const { count } = await db.from("organization_members").select("id", { count: "exact", head: true }).eq("organization_id", m.organization_id).eq("role", "owner").eq("is_active", true);
      if ((count ?? 0) <= 1) throw new StaffError("C'est le seul dirigeant actif : l'entreprise ne peut pas rester sans dirigeant.");
    }
    const { error } = await db.from("organization_members").update({ is_active: false }).eq("id", id);
    if (error) throw new StaffError("Désactivation impossible.");
    await logStaff("member.deactivated", { type: "organization_member", id }, { organization_id: m.organization_id, before: { is_active: true }, after: { is_active: false }, reason }, staff.userId);
    await audit({ organizationId: m.organization_id, action: "staff.member_deactivated", actorKind: "system", entityType: "organization_member", entityId: id, metadata: { reason } });
    revalidatePath("/admin/membres");
    return "Membre désactivé.";
  });
}

export async function resetMemberMfa(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "members.manage", stepUp: true }, async (staff) => {
    const id = str(form, "id");
    const reason = str(form, "reason").slice(0, 500);
    if (!isUuid(id)) throw new StaffError("Membre inconnu.");
    if (reason.length < 5) throw new StaffError("Indiquez comment l'identité de la personne a été vérifiée.");
    const db = staffDb();
    const { data: m } = await db.from("organization_members").select("organization_id, user_id").eq("id", id).maybeSingle();
    if (!m?.user_id) throw new StaffError("Ce membre n'a pas de compte.");
    const { data: staffRow } = await db.from("staff_members").select("user_id").eq("user_id", m.user_id).maybeSingle();
    if (staffRow) throw new StaffError("Ce compte appartient à l'équipe Sentinelle : passez par la super-administration.");
    const { data: factors, error } = await db.auth.admin.mfa.listFactors({ userId: m.user_id });
    if (error) throw new StaffError("Lecture des facteurs impossible.");
    const list = factors?.factors ?? [];
    for (const f of list) await db.auth.admin.mfa.deleteFactor({ id: f.id, userId: m.user_id });
    await logStaff("member.mfa_reset", { type: "organization_member", id }, { organization_id: m.organization_id, before: { factors: list.length }, after: { factors: 0 }, reason }, staff.userId);
    await audit({ organizationId: m.organization_id, action: "staff.mfa_reset", actorKind: "system", entityType: "organization_member", entityId: id, metadata: { factors: list.length } });
    await db.from("org_notifications").insert({ organization_id: m.organization_id, kind: "info", title: "Double authentification réinitialisée par l'équipe Sentinelle", body: "Un membre devra réactiver sa double authentification (Réglages > Sécurité). Si vous n'êtes pas à l'origine de la demande, contactez-nous." });
    revalidatePath("/admin/membres");
    return list.length ? `Double authentification réinitialisée (${list.length} facteur(s) supprimé(s)).` : "Aucun facteur à supprimer.";
  });
}

// --- Base de menaces ---------------------------------------------------------
export async function decideDispute(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "threats.moderate" }, async (staff) => {
    const id = str(form, "id");
    const decision = str(form, "decision");
    const note = str(form, "note").slice(0, 1000);
    if (!isUuid(id) || !["accepted", "rejected", "in_review"].includes(decision)) throw new StaffError("Données invalides.");
    if (decision !== "in_review" && note.length < 5) throw new StaffError("Une décision doit être motivée.");
    const db = staffDb();
    const { data: before } = await db.from("reputation_disputes").select("status, entry_id").eq("id", id).maybeSingle();
    if (!before) throw new StaffError("Contestation introuvable.");
    const { error } = await db.rpc("review_dispute", { dispute: id, new_status: decision, note: note || null });
    if (error) throw new StaffError(error.message.includes("non examinable") ? "Cette contestation n'est plus examinable." : "Décision impossible.");
    await logStaff("dispute.decided", { type: "reputation_dispute", id }, { before, after: { status: decision }, note }, staff.userId);
    revalidatePath("/admin/menaces");
    return decision === "accepted" ? "Contestation acceptée : l'entrée a été retirée." : decision === "rejected" ? "Contestation rejetée." : "Contestation passée en examen.";
  });
}

export async function moderateEntry(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "threats.moderate" }, async (staff) => {
    const id = str(form, "id");
    const op = str(form, "op");
    const reason = str(form, "reason").slice(0, 500);
    if (!isUuid(id) || !["takedown", "suspend"].includes(op)) throw new StaffError("Données invalides.");
    if (reason.length < 5) throw new StaffError("Indiquez le motif.");
    const db = staffDb();
    const { data: before } = await db.from("reputation_entries").select("kind, status, fraud_reports, legit_reports, source, category").eq("id", id).maybeSingle();
    if (!before) throw new StaffError("Entrée introuvable.");
    if (op === "takedown") {
      const { error } = await db.from("reputation_entries").delete().eq("id", id);
      if (error) throw new StaffError("Retrait impossible.");
    } else {
      const { error } = await db.from("reputation_entries").update({ status: "suspect" }).eq("id", id);
      if (error) throw new StaffError("Mise à jour impossible.");
    }
    await logStaff(op === "takedown" ? "threat.taken_down" : "threat.suspended", { type: "reputation_entry", id }, { before, after: op === "takedown" ? null : { status: "suspect" }, reason }, staff.userId);
    revalidatePath("/admin/menaces");
    return op === "takedown" ? "Entrée retirée de la base." : "Entrée ramenée à « signalé ».";
  });
}

const ThreatInput = z.object({
  kind: z.enum(["email", "domain", "phone", "iban", "url"]),
  value: z.string().min(3).max(300),
  category: z.enum(["fake_rib", "ceo_fraud", "phishing", "fake_advisor", "investment_scam", "other"]),
  label: z.string().max(200).optional(),
});

export async function createThreat(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "threats.moderate" }, async (staff) => {
    const p = ThreatInput.safeParse({ kind: str(form, "kind"), value: str(form, "value"), category: str(form, "category"), label: str(form, "label") || undefined });
    if (!p.success) throw new StaffError("Vérifiez le type, la valeur et la catégorie.");
    // La valeur n'est jamais stockée en clair : seule son empreinte (HMAC) entre dans la base. Statut « signalé ».
    const { error } = await staffDb().rpc("seed_threat", { kind: p.data.kind, raw: p.data.value, status: "suspect", category: p.data.category, label: p.data.label ?? "Signalement de l'équipe Sentinelle" });
    if (error) throw new StaffError("Enregistrement impossible.");
    await logStaff("threat.created", { type: "reputation_entry", id: null }, { kind: p.data.kind, category: p.data.category, status: "suspect" }, staff.userId);
    revalidatePath("/admin/menaces");
    return "Signalement ajouté à la base (statut « signalé »).";
  });
}

// --- Équipe Sentinelle ---------------------------------------------------------
async function findUserByEmail(email: string) {
  const db = staffDb();
  for (let page = 1; page <= 25; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

export async function addStaffMember(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "staff.manage", stepUp: true }, async (staff) => {
    const email = str(form, "email").toLowerCase();
    const role = str(form, "role") as StaffRole;
    if (!z.string().email().safeParse(email).success) throw new StaffError("Adresse invalide.");
    if (!assignableRoles(staff.role).includes(role)) throw new StaffError("Vous ne pouvez attribuer qu'un niveau inférieur au vôtre.");
    const user = await findUserByEmail(email);
    if (!user) throw new StaffError("Aucun compte pour cette adresse : la personne doit d'abord se connecter une fois.");
    const db = staffDb();
    const { data: existing } = await db.from("staff_members").select("role").eq("user_id", user.id).maybeSingle();
    if (existing) throw new StaffError("Cette personne fait déjà partie de l'équipe : modifiez son niveau dans la liste.");
    const { error } = await db.from("staff_members").insert({ user_id: user.id, role, created_by: staff.userId });
    if (error) throw new StaffError("Ajout impossible.");
    await logStaff("staff.added", { type: "staff", id: user.id }, { before: null, after: { role } }, staff.userId);
    revalidatePath("/admin/equipe");
    return "Membre de l'équipe ajouté. La double authentification lui sera demandée.";
  });
}

export async function changeStaffRole(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "staff.manage", stepUp: true }, async (staff) => {
    const userId = str(form, "user_id");
    const role = str(form, "role");
    if (!isUuid(userId)) throw new StaffError("Membre inconnu.");
    const db = staffDb();
    const { data: target } = await db.from("staff_members").select("role").eq("user_id", userId).maybeSingle();
    if (!target) throw new StaffError("Membre introuvable.");
    if (!canActOnStaff(staff, { userId, role: target.role })) throw new StaffError("Vous ne pouvez agir ni sur vous-même ni sur un niveau égal ou supérieur au vôtre.");
    if (role === "remove") {
      await db.from("staff_members").delete().eq("user_id", userId);
      await logStaff("staff.removed", { type: "staff", id: userId }, { before: { role: target.role }, after: null }, staff.userId);
      revalidatePath("/admin/equipe");
      return "Accès à la console retiré.";
    }
    if (!STAFF_ROLES.includes(role as StaffRole) || !assignableRoles(staff.role).includes(role as StaffRole)) throw new StaffError("Niveau non attribuable.");
    await db.from("staff_members").update({ role }).eq("user_id", userId);
    await logStaff("staff.role_changed", { type: "staff", id: userId }, { before: { role: target.role }, after: { role } }, staff.userId);
    revalidatePath("/admin/equipe");
    return "Niveau modifié.";
  });
}

// --- Reprise après inactivité ---------------------------------------------------
export type ReauthState = { error?: string } | undefined;

export async function reauthenticate(_: ReauthState, form: FormData): Promise<ReauthState> {
  const staff = await staffForReauth();
  if (!staff) return { error: "Session invalide. Reconnectez-vous." };
  const err = await verifyStepUp(staff, String(form.get("code") ?? ""));
  if (err) return { error: err };
  const next = safeNext(String(form.get("next") ?? "/admin"));
  redirect(next.startsWith("/admin") ? next : "/admin");
}
