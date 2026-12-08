"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runStaffAction, logStaff, StaffError, type StaffActionResult } from "@/core/staff/staff";
import { staffDb, isUuid } from "@/core/staff/db";
import { applySanction, liftSanction } from "@/core/staff/sanctions";
import { requestPending } from "@/core/staff/four-eyes";
import { can, liftPermission, sanctionPermission, SANCTION_KINDS, type SanctionKind } from "@/core/staff/permissions";
import { runModerationBots, RULE_LABELS } from "@/core/moderation/bots";
import { runEscalation } from "@/core/moderation/escalation";

/** Actions de modération : signalements, robots, sanctions. Droits revérifiés dans chaque action. */
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function resolveFlag(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "moderation.manage" }, async (staff) => {
    const id = str(form, "id");
    const decision = str(form, "decision") === "dismissed" ? "dismissed" : "resolved";
    const note = str(form, "note").slice(0, 2000);
    if (!isUuid(id)) throw new StaffError("Signalement inconnu.");
    if (decision === "resolved" && note.length < 3) throw new StaffError("Indiquez en quelques mots ce qui a été fait.");
    const db = staffDb();
    const { data: before } = await db.from("moderation_flags").select("status, organization_id, rule").eq("id", id).maybeSingle();
    if (!before) throw new StaffError("Signalement introuvable.");
    if (before.status !== "open") throw new StaffError("Ce signalement est déjà traité.");
    const { error } = await db
      .from("moderation_flags")
      .update({ status: decision, resolution: note || null, resolved_by: staff.userId, resolved_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "open");
    if (error) throw new StaffError("Mise à jour impossible.");
    // Signalements de la communauté rattachés : examinés (traité) ou écartés
    await db.from("community_reports").update({ status: decision === "resolved" ? "reviewed" : "dismissed" }).eq("flag_id", id).eq("status", "new");
    await logStaff(`flag.${decision}`, { type: "moderation_flag", id }, { before: { status: before.status }, after: { status: decision }, note, organization_id: before.organization_id, rule: before.rule }, staff.userId);
    revalidatePath("/admin/moderation");
    return decision === "resolved" ? "Signalement traité." : "Signalement écarté.";
  });
}

const FlagInput = z.object({
  organization_id: z.string().uuid().optional().or(z.literal("")),
  severity: z.enum(["low", "medium", "high"]),
  title: z.string().min(3).max(200),
  detail: z.string().max(2000).optional(),
});

export async function createFlag(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "flags.create" }, async (staff) => {
    const p = FlagInput.safeParse({ organization_id: str(form, "organization_id"), severity: str(form, "severity"), title: str(form, "title"), detail: str(form, "detail") });
    if (!p.success) throw new StaffError("Vérifiez le titre (3 caractères au moins) et l'identifiant de l'entreprise.");
    const orgId = p.data.organization_id || null;
    const db = staffDb();
    if (orgId) {
      const { data: org } = await db.from("organizations").select("id").eq("id", orgId).maybeSingle();
      if (!org) throw new StaffError("Entreprise introuvable.");
    }
    // Règle unique par signalement manuel : plusieurs signalements manuels peuvent rester ouverts pour une même entreprise
    const rule = `staff.manual.${randomBytes(4).toString("hex")}`;
    const { data, error } = await db
      .from("moderation_flags")
      .insert({ organization_id: orgId, source: "staff", rule, severity: p.data.severity, title: p.data.title, detail: p.data.detail ? { note: p.data.detail } : {} })
      .select("id")
      .single();
    if (error || !data) throw new StaffError("Le signalement n'a pas pu être créé.");
    await logStaff("flag.created", { type: "moderation_flag", id: data.id }, { after: { organization_id: orgId, severity: p.data.severity, title: p.data.title } }, staff.userId);
    revalidatePath("/admin/moderation");
    return "Signalement créé.";
  });
}

export async function runBotsNow(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  return runStaffAction(form, { permission: "bots.run" }, async (staff) => {
    const counts = await runModerationBots();
    const escalation = await runEscalation();
    await logStaff("bots.run", { type: "moderation", id: null }, { created: counts, escalation }, staff.userId);
    revalidatePath("/admin/moderation");
    const total = Object.values(counts).filter((n) => n > 0).reduce((a, b) => a + b, 0);
    const failed = Object.entries(counts).filter(([, n]) => n < 0).map(([r]) => RULE_LABELS[r] ?? r);
    return `${total} nouveau(x) signalement(s), ${escalation.fired} escalade(s).${failed.length ? ` Règles en échec : ${failed.join(", ")}.` : ""}`;
  });
}

export async function addSanction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  const kind = str(form, "kind") as SanctionKind;
  if (!SANCTION_KINDS.includes(kind)) return { ok: false, message: "Type de sanction inconnu." };
  const expiresRaw = str(form, "expires_at");
  const permanent = kind === "banned" && !expiresRaw;
  const high = kind === "suspended" || kind === "banned";
  return runStaffAction(form, { permission: sanctionPermission(kind, permanent), stepUp: high }, async (staff) => {
    const orgId = str(form, "organization_id");
    const reason = str(form, "reason").slice(0, 2000);
    if (!isUuid(orgId)) throw new StaffError("Entreprise inconnue.");
    if (reason.length < 10) throw new StaffError("Motivez la sanction (10 caractères au moins) : elle est communiquée à l'entreprise.");
    let expiresAt: string | null = null;
    if (expiresRaw) {
      const d = new Date(expiresRaw);
      if (Number.isNaN(d.getTime()) || d.getTime() < Date.now() + 60_000) throw new StaffError("La date de fin doit être dans le futur.");
      expiresAt = d.toISOString();
    }
    if (permanent) {
      await requestPending(staff, "sanction.permanent_ban", { type: "organization", id: orgId }, { organizationId: orgId, reason }, `Bannissement définitif : ${reason.slice(0, 140)}`);
      revalidatePath(`/admin/entreprises/${orgId}`);
      return "Bannissement définitif demandé : il attend la validation d'une autre personne de l'équipe (admin ou plus).";
    }
    await applySanction(staff, { organizationId: orgId, kind, reason, expiresAt });
    revalidatePath(`/admin/entreprises/${orgId}`);
    revalidatePath("/admin/reseau");
    return "Sanction appliquée et entreprise prévenue.";
  });
}

export async function removeSanction(_: StaffActionResult, form: FormData): Promise<StaffActionResult> {
  // Droit minimal vérifié d'abord, puis le droit exact selon la gravité de la sanction
  return runStaffAction(form, { permission: "sanctions.minor" }, async (staff) => {
    const id = str(form, "id");
    if (!isUuid(id)) throw new StaffError("Sanction inconnue.");
    const { data: s } = await staffDb().from("org_sanctions").select("kind, organization_id").eq("id", id).maybeSingle();
    if (!s) throw new StaffError("Sanction introuvable.");
    if (!can(staff.role, liftPermission(s.kind as SanctionKind))) throw new StaffError("Droit insuffisant pour lever cette sanction.");
    await liftSanction(staff, id, str(form, "note").slice(0, 500));
    revalidatePath(`/admin/entreprises/${s.organization_id}`);
    return "Sanction levée.";
  });
}
