"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runStaffAction, logStaff, StaffError, type StaffActionResult } from "@/core/staff/staff";
import { staffDb, isUuid } from "@/core/staff/db";
import { rank, STAFF_ROLES, canActOnStaff, type StaffRole } from "@/core/staff/permissions";
import { audit } from "@/core/audit/log";
import { clientIp } from "@/core/security/client-ip";
import {
  addMonths, eraseAccount, parseIpPrefixes, userIdByEmail, PRIVACY_KINDS, PRIVACY_STATUSES, REVIEW_PERIOD_MONTHS,
  type PrivacyKind, type PrivacyStatus,
} from "@/core/staff/compliance";

/** Actions de la console : opérations réseau (verrou, fusion, transfert), RGPD, revue des accès. */
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// --- Confirmation d'identité (code TOTP frais pour 5 minutes, avant un téléchargement sensible) ---------------
export async function confirmIdentity(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "overview.read", stepUp: true }, async () => {
    revalidatePath("/admin/rgpd");
    revalidatePath("/admin/logs/export");
    return "Identité confirmée pour 5 minutes : vous pouvez télécharger.";
  });
}

// --- Verrou de la fiche publique --------------------------------------------------------------------------------
export async function setPublicLock(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "orgs.lock" }, async (staff) => {
    const id = str(form, "organization_id");
    const lock = str(form, "lock") === "1";
    const reason = str(form, "reason").slice(0, 500);
    if (!isUuid(id)) throw new StaffError("Entreprise inconnue.");
    if (lock && reason.length < 5) throw new StaffError("Indiquez le motif du verrou (contestation en cours…).");
    const db = staffDb();
    const { data: org } = await db.from("organizations").select("public_locked, public_locked_reason").eq("id", id).maybeSingle();
    if (!org) throw new StaffError("Entreprise introuvable.");
    const { error } = await db
      .from("organizations")
      .update(lock ? { public_locked: true, public_locked_reason: reason, public_locked_at: new Date().toISOString() } : { public_locked: false, public_locked_reason: null, public_locked_at: null })
      .eq("id", id);
    if (error) throw new StaffError("Modification impossible (migration 0037 appliquée ?).");
    await logStaff(lock ? "org.public_locked" : "org.public_unlocked", { type: "organization", id }, { organization_id: id, before: org, after: { public_locked: lock }, reason: reason || null }, staff.userId);
    await audit({ organizationId: id, action: lock ? "staff.public_page_locked" : "staff.public_page_unlocked", actorKind: "system", entityType: "organization", entityId: id, metadata: {} });
    revalidatePath(`/admin/entreprises/${id}`);
    return lock ? "Fiche publique verrouillée : elle affiche « fiche en cours de vérification »." : "Fiche publique déverrouillée.";
  });
}

// --- Fusion de doublons -----------------------------------------------------------------------------------------
export async function mergeOrganizations(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "orgs.merge", stepUp: true }, async (staff) => {
    const kept = str(form, "kept");
    const merged = str(form, "merged");
    const reason = str(form, "reason").slice(0, 1000);
    if (!isUuid(kept) || !isUuid(merged)) throw new StaffError("Choisissez les deux fiches.");
    if (kept === merged) throw new StaffError("Choisissez deux fiches différentes.");
    if (reason.length < 10) throw new StaffError("Expliquez pourquoi ces deux fiches sont des doublons (10 caractères au moins).");
    if (str(form, "confirm_name") === "") throw new StaffError("Recopiez le nom de la fiche absorbée pour confirmer.");
    const db = staffDb();
    const { data: m } = await db.from("organizations").select("name").eq("id", merged).maybeSingle();
    if (!m) throw new StaffError("Fiche absorbée introuvable.");
    if (str(form, "confirm_name").toLowerCase() !== String(m.name).toLowerCase()) throw new StaffError("Le nom recopié ne correspond pas à la fiche absorbée.");
    const { data, error } = await db.rpc("staff_merge_organizations", { p_kept: kept, p_merged: merged, p_by: staff.userId, p_reason: reason });
    if (error) throw new StaffError(error.message.startsWith("Fusion impossible") || error.message.startsWith("Les deux") || error.message.startsWith("Fiche") ? error.message : "Fusion impossible : rien n'a été modifié.");
    const summary = data as { merge_id: string; tables: { table: string; moved: number; duplicates: number }[]; duplicate_members: number };
    await logStaff("org.merged", { type: "organization", id: kept }, { organization_id: kept, merged_id: merged, merged_name: m.name, reason, summary }, staff.userId);
    await audit({ organizationId: kept, action: "staff.organization_merged", actorKind: "system", entityType: "organization", entityId: kept, metadata: { merged_id: merged, merge_id: summary.merge_id } });
    revalidatePath("/admin/reseau");
    revalidatePath("/admin/reseau/operations");
    const moved = summary.tables.reduce((a, t) => a + t.moved, 0);
    return `Fusion faite : ${moved} ligne(s) reprise(s), ${summary.duplicate_members} membre(s) en double retiré(s). La fiche « ${m.name} » n'existe plus.`;
  });
}

// --- Transfert d'un espace --------------------------------------------------------------------------------------
export async function transferOrganization(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "orgs.transfer", stepUp: true }, async (staff) => {
    const orgId = str(form, "organization_id");
    const memberId = str(form, "member_id");
    const reason = str(form, "reason").slice(0, 1000);
    const demote = form.get("demote") === "1";
    if (!isUuid(orgId) || !isUuid(memberId)) throw new StaffError("Choisissez l'entreprise et le nouveau dirigeant.");
    if (reason.length < 10) throw new StaffError("Indiquez le motif et comment la demande a été vérifiée (10 caractères au moins).");
    const db = staffDb();
    const { data, error } = await db.rpc("staff_transfer_organization", { p_org: orgId, p_member: memberId, p_by: staff.userId, p_reason: reason, p_demote: demote });
    if (error) throw new StaffError(/^(Ce membre|Le nouveau|Entreprise|Indiquez)/.test(error.message) ? error.message : "Transfert impossible : rien n'a été modifié.");
    const r = data as { transfer_id: string; previous_owners: number };
    await logStaff("org.transferred", { type: "organization", id: orgId }, { organization_id: orgId, member_id: memberId, demote, reason, previous_owners: r.previous_owners }, staff.userId);
    await audit({ organizationId: orgId, action: "staff.ownership_transferred", actorKind: "system", entityType: "organization_member", entityId: memberId, metadata: { transfer_id: r.transfer_id, demote } });
    await db.from("org_notifications").insert({
      organization_id: orgId, kind: "info", title: "Changement de dirigeant de l'espace",
      body: "L'équipe Sentinelle a transféré la propriété de votre espace à un autre membre, à la suite d'une demande vérifiée. Si vous n'êtes pas à l'origine de cette demande, contactez-nous.",
    });
    revalidatePath(`/admin/entreprises/${orgId}`);
    revalidatePath("/admin/reseau/operations");
    return demote ? "Propriété transférée ; les anciens dirigeants sont devenus administrateurs." : "Propriété transférée.";
  });
}

// --- Demandes RGPD ----------------------------------------------------------------------------------------------
export async function createPrivacyRequest(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "privacy.requests" }, async (staff) => {
    const kind = str(form, "kind") as PrivacyKind;
    const email = str(form, "email").toLowerCase();
    const note = str(form, "note").slice(0, 2000) || null;
    const receivedRaw = str(form, "received_at");
    const orgRaw = str(form, "organization_id");
    if (!PRIVACY_KINDS.includes(kind)) throw new StaffError("Type de demande inconnu.");
    if (!z.string().email().max(320).safeParse(email).success) throw new StaffError("Adresse de la personne invalide.");
    if (orgRaw && !isUuid(orgRaw)) throw new StaffError("Identifiant d'entreprise invalide (laisser vide si aucune).");
    let received = new Date();
    if (receivedRaw) {
      received = new Date(`${receivedRaw}T12:00:00Z`);
      if (Number.isNaN(received.getTime()) || received.getTime() > Date.now() + 86_400_000) throw new StaffError("Date de réception invalide.");
    }
    const userId = await userIdByEmail(email);
    const db = staffDb();
    const { data, error } = await db
      .from("privacy_requests")
      .insert({ kind, requester_email: email, organization_id: orgRaw || null, user_id: userId, received_at: received.toISOString(), note, created_by: staff.userId })
      .select("id")
      .single();
    if (error) throw new StaffError("Enregistrement impossible.");
    await logStaff("privacy.request_created", { type: "privacy_request", id: data.id }, { kind, account_found: !!userId }, staff.userId);
    revalidatePath("/admin/rgpd");
    return userId ? "Demande enregistrée (compte Sentinelle trouvé pour cette adresse). Échéance : un mois." : "Demande enregistrée. Aucun compte pour cette adresse : seules les listes (lettre, attente, tickets) seront concernées.";
  });
}

export async function updatePrivacyRequest(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "privacy.requests" }, async (staff) => {
    const id = str(form, "id");
    const status = str(form, "status") as PrivacyStatus;
    const note = str(form, "note").slice(0, 2000);
    if (!isUuid(id)) throw new StaffError("Demande inconnue.");
    if (!PRIVACY_STATUSES.includes(status)) throw new StaffError("Statut inconnu.");
    if (status === "rejected" && note.length < 10) throw new StaffError("Un refus doit être motivé (la personne doit en connaître la raison et ses voies de recours).");
    const db = staffDb();
    const { data: before } = await db.from("privacy_requests").select("status, note").eq("id", id).maybeSingle();
    if (!before) throw new StaffError("Demande introuvable.");
    const { error } = await db.from("privacy_requests").update({ status, note: note || before.note, handled_by: staff.userId }).eq("id", id);
    if (error) throw new StaffError("Mise à jour impossible.");
    await logStaff("privacy.request_updated", { type: "privacy_request", id }, { before: { status: before.status }, after: { status } }, staff.userId);
    revalidatePath("/admin/rgpd");
    return "Demande mise à jour.";
  });
}

export async function erasePrivacySubject(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "privacy.requests", stepUp: true }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Demande inconnue.");
    const db = staffDb();
    const { data: req } = await db.from("privacy_requests").select("kind, status, requester_email, user_id").eq("id", id).maybeSingle();
    if (!req) throw new StaffError("Demande introuvable.");
    if (req.kind !== "erasure") throw new StaffError("Ce n'est pas une demande d'effacement.");
    if (req.status === "done" || req.status === "rejected") throw new StaffError("Cette demande est déjà close.");
    const userId: string | null = req.user_id ?? (await userIdByEmail(req.requester_email));
    if (userId) {
      const { data: isStaff } = await db.from("staff_members").select("user_id").eq("user_id", userId).maybeSingle();
      if (isStaff) throw new StaffError("Ce compte appartient à l'équipe Sentinelle : retirez d'abord son accès (super-administration).");
      // Jamais d'espace sans dirigeant : seul dirigeant actif → transférer d'abord
      const { data: owned } = await db.from("organization_members").select("organization_id").eq("user_id", userId).eq("role", "owner").eq("is_active", true);
      for (const o of (owned ?? []) as { organization_id: string }[]) {
        const { count } = await db.from("organization_members").select("id", { count: "exact", head: true }).eq("organization_id", o.organization_id).eq("role", "owner").eq("is_active", true);
        if ((count ?? 0) <= 1) throw new StaffError("Cette personne est le seul dirigeant actif d'un espace : transférez d'abord la propriété (Réseau > Doublons et transferts).");
      }
    }
    let result: Record<string, unknown>;
    try {
      result = await eraseAccount({ userId, email: req.requester_email });
    } catch (e) {
      throw new StaffError(e instanceof Error ? e.message : "Effacement impossible.");
    }
    await db.from("privacy_requests").update({ status: "done", handled_by: staff.userId, note: "Effacement réalisé depuis la console." }).eq("id", id);
    await logStaff("privacy.erasure_done", { type: "privacy_request", id }, { account_deleted: !!userId, newsletter: result.newsletter, waitlist: result.waitlist }, staff.userId);
    revalidatePath("/admin/rgpd");
    return userId ? "Compte effacé, fiches de membre anonymisées, demande close." : "Aucun compte : inscriptions par adresse supprimées, demande close.";
  });
}

// --- Revue des accès de l'équipe ----------------------------------------------------------------------------------
export async function recordAccessReview(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "access.review", stepUp: true }, async (staff) => {
    const summary = str(form, "summary").slice(0, 2000);
    if (summary.length < 10) throw new StaffError("Résumez la revue (accès retirés, niveaux modifiés, ou « aucun changement »).");
    const db = staffDb();
    const { data: members } = await db.from("staff_members").select("user_id, role, last_seen, allowed_ip_prefixes, expires_at");
    const next = addMonths(new Date(), REVIEW_PERIOD_MONTHS);
    const { error } = await db.from("staff_access_reviews").insert({ reviewer: staff.userId, summary, snapshot: members ?? [], next_due_at: next.toISOString() });
    if (error) throw new StaffError("Enregistrement impossible.");
    await logStaff("staff.access_review", { type: "staff", id: null }, { members: members?.length ?? 0, next_due_at: next.toISOString() }, staff.userId);
    revalidatePath("/admin/acces");
    return `Revue enregistrée. Prochaine revue avant le ${next.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}.`;
  });
}

export async function setStaffIpPrefixes(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "access.review", stepUp: true }, async (staff) => {
    const userId = str(form, "user_id");
    if (!isUuid(userId)) throw new StaffError("Membre inconnu.");
    const { prefixes, invalid } = parseIpPrefixes(str(form, "prefixes"));
    if (invalid.length) throw new StaffError(`Préfixe(s) invalide(s) : ${invalid.slice(0, 3).join(", ")}. Exemple : 203.0.113. ou 2001:db8:`);
    if (prefixes.length > 20) throw new StaffError("20 préfixes au plus.");
    const db = staffDb();
    const { data: target } = await db.from("staff_members").select("role, allowed_ip_prefixes").eq("user_id", userId).maybeSingle();
    if (!target) throw new StaffError("Membre introuvable.");
    const self = userId === staff.userId;
    if (!self && !canActOnStaff(staff, { userId, role: target.role as StaffRole })) throw new StaffError("Vous ne pouvez restreindre que vous-même ou un niveau inférieur au vôtre.");
    if (self && prefixes.length) {
      const ip = await clientIp();
      if (!prefixes.some((p) => ip.startsWith(p))) throw new StaffError("Votre adresse actuelle n'est pas dans la liste : vous perdriez l'accès. Ajoutez d'abord le préfixe de votre réseau.");
    }
    const { error } = await db.from("staff_members").update({ allowed_ip_prefixes: prefixes }).eq("user_id", userId);
    if (error) throw new StaffError("Modification impossible.");
    await logStaff("staff.ip_prefixes_changed", { type: "staff", id: userId }, { before: { prefixes: target.allowed_ip_prefixes ?? [] }, after: { prefixes } }, staff.userId);
    revalidatePath("/admin/acces");
    return prefixes.length ? `Accès limité à ${prefixes.length} préfixe(s) d'adresse.` : "Restriction par adresse retirée.";
  });
}

export async function createEmergencyAccess(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "access.review", stepUp: true }, async (staff) => {
    const email = str(form, "email").toLowerCase();
    const role = str(form, "role") as StaffRole;
    const hours = Number(str(form, "hours"));
    const reason = str(form, "reason").slice(0, 500);
    if (!z.string().email().safeParse(email).success) throw new StaffError("Adresse invalide.");
    if (!STAFF_ROLES.includes(role) || rank(role) > rank("admin") || rank(role) >= rank(staff.role)) throw new StaffError("Niveau non attribuable (Administration au plus).");
    if (!Number.isInteger(hours) || hours < 1 || hours > 72) throw new StaffError("Durée entre 1 et 72 heures.");
    if (reason.length < 10) throw new StaffError("Indiquez le motif de l'accès d'urgence.");
    const userId = await userIdByEmail(email);
    if (!userId) throw new StaffError("Aucun compte pour cette adresse : la personne doit d'abord se connecter une fois.");
    const db = staffDb();
    const { data: existing } = await db.from("staff_members").select("role").eq("user_id", userId).maybeSingle();
    if (existing) throw new StaffError("Cette personne fait déjà partie de l'équipe : l'accès d'urgence est réservé aux personnes extérieures à l'équipe.");
    const expires = new Date(Date.now() + hours * 3_600_000).toISOString();
    const { error } = await db.from("staff_members").insert({ user_id: userId, role, created_by: staff.userId, expires_at: expires });
    if (error) throw new StaffError("Création impossible.");
    await logStaff("staff.emergency_access", { type: "staff", id: userId }, { before: null, after: { role, expires_at: expires }, reason }, staff.userId);
    revalidatePath("/admin/acces");
    return `Accès d'urgence créé jusqu'au ${new Date(expires).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" })}. La double authentification reste exigée.`;
  });
}

export async function endEmergencyAccess(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "access.review", stepUp: true }, async (staff) => {
    const userId = str(form, "user_id");
    if (!isUuid(userId)) throw new StaffError("Membre inconnu.");
    const db = staffDb();
    const { data: target } = await db.from("staff_members").select("role, expires_at").eq("user_id", userId).maybeSingle();
    if (!target?.expires_at) throw new StaffError("Ce n'est pas un accès d'urgence.");
    if (userId === staff.userId) throw new StaffError("Vous ne pouvez pas agir sur votre propre accès.");
    const { error } = await db.from("staff_members").delete().eq("user_id", userId);
    if (error) throw new StaffError("Retrait impossible.");
    await logStaff("staff.emergency_access_ended", { type: "staff", id: userId }, { before: { role: target.role, expires_at: target.expires_at }, after: null }, staff.userId);
    revalidatePath("/admin/acces");
    return "Accès d'urgence retiré.";
  });
}
