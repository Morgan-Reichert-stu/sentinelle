"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runStaffAction, logStaff, StaffError, type StaffActionResult } from "@/core/staff/staff";
import { staffDb, isUuid } from "@/core/staff/db";
import { SANCTION_KINDS, type SanctionKind } from "@/core/staff/permissions";
import { decideAppeal } from "@/core/moderation/appeals";
import { Condition, ESCALATION_ACTIONS } from "@/core/moderation/escalation";

/** Modération avancée : modèles, règles d'escalade, appels. Droits revérifiés dans chaque action. */
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const RULES_PATH = "/admin/moderation/regles";

// -----------------------------------------------------------------------------
// Modèles de décisions et de motifs (droit tickets.templates)
// -----------------------------------------------------------------------------
const TemplateInput = z.object({
  kind: z.enum(["decision", "motif"]),
  title: z.string().min(3).max(120),
  body: z.string().min(3).max(2000),
  sanction_kind: z.enum(SANCTION_KINDS).nullable(),
});

export async function saveTemplate(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.templates" }, async (staff) => {
    const id = str(form, "id");
    const kind = str(form, "kind");
    const p = TemplateInput.safeParse({
      kind,
      title: str(form, "title"),
      body: str(form, "body"),
      sanction_kind: kind === "motif" && str(form, "sanction_kind") ? str(form, "sanction_kind") : null,
    });
    if (!p.success) throw new StaffError("Vérifiez le titre (3 à 120 caractères) et le texte (3 à 2 000 caractères).");
    const db = staffDb();
    if (id) {
      if (!isUuid(id)) throw new StaffError("Modèle inconnu.");
      const { data: before } = await db.from("moderation_templates").select("title, body, sanction_kind, kind").eq("id", id).maybeSingle();
      if (!before) throw new StaffError("Modèle introuvable.");
      const { error } = await db
        .from("moderation_templates")
        .update({ title: p.data.title, body: p.data.body, sanction_kind: before.kind === "motif" ? p.data.sanction_kind : null, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw new StaffError("Le modèle n'a pas pu être enregistré.");
      await logStaff("moderation_template.updated", { type: "moderation_template", id }, { before, after: { title: p.data.title, sanction_kind: p.data.sanction_kind } }, staff.userId);
    } else {
      const { data, error } = await db.from("moderation_templates").insert({ ...p.data, created_by: staff.userId }).select("id").single();
      if (error || !data) throw new StaffError("Le modèle n'a pas pu être créé.");
      await logStaff("moderation_template.created", { type: "moderation_template", id: data.id }, { after: { kind: p.data.kind, title: p.data.title } }, staff.userId);
    }
    revalidatePath(RULES_PATH);
    return id ? "Modèle enregistré." : "Modèle créé.";
  });
}

export async function deleteTemplate(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "tickets.templates" }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Modèle inconnu.");
    const db = staffDb();
    const { data: before } = await db.from("moderation_templates").select("kind, title").eq("id", id).maybeSingle();
    if (!before) throw new StaffError("Modèle introuvable.");
    const { error } = await db.from("moderation_templates").delete().eq("id", id);
    if (error) throw new StaffError("Suppression impossible.");
    await logStaff("moderation_template.deleted", { type: "moderation_template", id }, { before }, staff.userId);
    revalidatePath(RULES_PATH);
    return "Modèle supprimé.";
  });
}

// -----------------------------------------------------------------------------
// Règles d'escalade (droit escalation.manage)
// -----------------------------------------------------------------------------
const RuleInput = z.object({ name: z.string().min(3).max(120), action: z.enum(ESCALATION_ACTIONS), condition: Condition });

export async function saveEscalationRule(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "escalation.manage" }, async (staff) => {
    const id = str(form, "id");
    const p = RuleInput.safeParse({
      name: str(form, "name"),
      action: str(form, "action"),
      condition: { severity: str(form, "severity"), count: str(form, "count"), window_hours: str(form, "window_hours") },
    });
    if (!p.success) throw new StaffError("Vérifiez le nom (3 caractères au moins), le nombre (1 à 1 000) et la fenêtre (1 à 720 heures).");
    const db = staffDb();
    const now = new Date().toISOString();
    if (id) {
      if (!isUuid(id)) throw new StaffError("Règle inconnue.");
      const { data: before } = await db.from("escalation_rules").select("name, condition, action, enabled").eq("id", id).maybeSingle();
      if (!before) throw new StaffError("Règle introuvable.");
      const { error } = await db.from("escalation_rules").update({ ...p.data, updated_by: staff.userId, updated_at: now }).eq("id", id);
      if (error) throw new StaffError(error.code === "23505" ? "Une règle porte déjà ce nom." : "La règle n'a pas pu être enregistrée.");
      await logStaff("escalation_rule.updated", { type: "escalation_rule", id }, { before, after: p.data }, staff.userId);
    } else {
      const { data, error } = await db.from("escalation_rules").insert({ ...p.data, enabled: true, updated_by: staff.userId }).select("id").single();
      if (error || !data) throw new StaffError(error?.code === "23505" ? "Une règle porte déjà ce nom." : "La règle n'a pas pu être créée.");
      await logStaff("escalation_rule.created", { type: "escalation_rule", id: data.id }, { after: p.data }, staff.userId);
    }
    revalidatePath(RULES_PATH);
    return id ? "Règle enregistrée." : "Règle créée et activée.";
  });
}

export async function toggleEscalationRule(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "escalation.manage" }, async (staff) => {
    const id = str(form, "id");
    const enabled = str(form, "enabled") === "true";
    if (!isUuid(id)) throw new StaffError("Règle inconnue.");
    const { data, error } = await staffDb()
      .from("escalation_rules")
      .update({ enabled, updated_by: staff.userId, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error || !data) throw new StaffError("La règle n'a pas pu être modifiée.");
    await logStaff("escalation_rule.toggled", { type: "escalation_rule", id }, { after: { enabled } }, staff.userId);
    revalidatePath(RULES_PATH);
    return enabled ? "Règle activée." : "Règle désactivée.";
  });
}

export async function deleteEscalationRule(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "escalation.manage" }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Règle inconnue.");
    const db = staffDb();
    const { data: before } = await db.from("escalation_rules").select("name, condition, action, enabled").eq("id", id).maybeSingle();
    if (!before) throw new StaffError("Règle introuvable.");
    const { error } = await db.from("escalation_rules").delete().eq("id", id);
    if (error) throw new StaffError("Suppression impossible.");
    await logStaff("escalation_rule.deleted", { type: "escalation_rule", id }, { before }, staff.userId);
    revalidatePath(RULES_PATH);
    return "Règle supprimée.";
  });
}

// -----------------------------------------------------------------------------
// Appels des sanctions (droit appeals.decide ; jamais l'auteur de la sanction)
// -----------------------------------------------------------------------------
export async function decideAppealAction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  const decision = str(form, "decision");
  // Annuler ou alléger lève une sanction : code TOTP frais demandé
  const heavy = decision === "overturned" || decision === "partially";
  return runStaffAction(form, { permission: "appeals.decide", stepUp: heavy }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Appel inconnu.");
    if (decision !== "upheld" && decision !== "overturned" && decision !== "partially") throw new StaffError("Choisissez une décision.");
    const note = str(form, "note").slice(0, 2000);
    if (note.length < 10) throw new StaffError("Motivez la décision (10 caractères au moins) : elle est communiquée à l'entreprise.");
    const kindRaw = str(form, "lighter_kind");
    const lighterKind = kindRaw && SANCTION_KINDS.includes(kindRaw as SanctionKind) ? (kindRaw as SanctionKind) : null;
    let lighterExpiresAt: string | null = null;
    const endRaw = str(form, "lighter_expires_at");
    if (endRaw) {
      const d = new Date(endRaw);
      if (Number.isNaN(d.getTime())) throw new StaffError("Date de fin invalide.");
      lighterExpiresAt = d.toISOString();
    }
    const msg = await decideAppeal(staff, id, { status: decision, note, lighterKind, lighterExpiresAt });
    revalidatePath("/admin/appels");
    revalidatePath(`/admin/appels/${id}`);
    return msg;
  });
}
