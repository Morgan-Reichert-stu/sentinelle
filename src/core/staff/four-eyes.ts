import "server-only";
import { staffDb } from "./db";
import { logStaff, StaffError, type Staff } from "./staff";
import { applySanction } from "./sanctions";
import { resetFeatureCache, type FeatureKey } from "./features";

/**
 * DOUBLE VALIDATION (« quatre yeux ») : l'action est créée « en attente » et ne s'exécute qu'après l'accord
 * d'un AUTRE membre de l'équipe de niveau admin ou plus (contrainte aussi en base). Expire après 24 h.
 * Actions concernées : bannissement définitif, activation de la lecture seule générale.
 */
export type PendingKind = "sanction.permanent_ban" | "feature.global_readonly";

export const PENDING_LABELS: Record<PendingKind, string> = {
  "sanction.permanent_ban": "Bannissement définitif",
  "feature.global_readonly": "Lecture seule générale",
};

export async function requestPending(
  staff: Staff,
  action: PendingKind,
  target: { type: string; id: string | null },
  payload: Record<string, unknown>,
  summary: string,
): Promise<string> {
  const db = staffDb();
  const { data: dup } = await db
    .from("staff_pending_actions")
    .select("id")
    .eq("action", action)
    .eq("status", "pending")
    .eq("target_id", target.id ?? "")
    .gt("expires_at", new Date().toISOString())
    .limit(1);
  if (dup && dup.length) throw new StaffError("Une demande identique attend déjà une seconde validation.");
  const { data, error } = await db
    .from("staff_pending_actions")
    .insert({ action, target_type: target.type, target_id: target.id ?? "", payload, summary, requested_by: staff.userId })
    .select("id")
    .single();
  if (error || !data) throw new StaffError("La demande n'a pas pu être enregistrée.");
  await logStaff("pending.requested", { type: target.type, id: target.id }, { pending_id: data.id, action, payload }, staff.userId);
  return data.id as string;
}

export async function setFeatureFlag(staff: Staff, key: FeatureKey, enabled: boolean, message: string | null, extra: Record<string, unknown> = {}) {
  const db = staffDb();
  const { data: before } = await db.from("feature_flags").select("enabled, message").eq("key", key).maybeSingle();
  const { error } = await db
    .from("feature_flags")
    .upsert({ key, enabled, message, updated_by: staff.userId, updated_at: new Date().toISOString() });
  if (error) throw new StaffError("Le réglage n'a pas pu être enregistré.");
  resetFeatureCache();
  await logStaff("feature.updated", { type: "feature", id: key }, { before, after: { enabled, message }, ...extra }, staff.userId);
}

/** Accorde ou refuse une demande en attente (jamais la sienne). L'accord exécute l'action. */
export async function decidePending(staff: Staff, id: string, approve: boolean): Promise<string> {
  const db = staffDb();
  const { data: p } = await db.from("staff_pending_actions").select("*").eq("id", id).maybeSingle();
  if (!p) throw new StaffError("Demande introuvable.");
  if (p.status !== "pending") throw new StaffError("Cette demande a déjà été traitée.");
  if (new Date(p.expires_at).getTime() < Date.now()) {
    await db.from("staff_pending_actions").update({ status: "expired" }).eq("id", id).eq("status", "pending");
    throw new StaffError("Cette demande a expiré (24 h). Elle doit être refaite.");
  }
  if (p.requested_by === staff.userId) throw new StaffError("La seconde validation doit venir d'une autre personne de l'équipe.");

  const { data: claimed } = await db
    .from("staff_pending_actions")
    .update({ status: approve ? "approved" : "rejected", decided_by: staff.userId, decided_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pending")
    .select("id");
  if (!claimed?.length) throw new StaffError("Cette demande vient d'être traitée par quelqu'un d'autre.");
  await logStaff(approve ? "pending.approved" : "pending.rejected", { type: p.target_type, id: p.target_id }, { pending_id: id, action: p.action, requested_by: p.requested_by }, staff.userId);
  if (!approve) return "Demande refusée.";

  const payload = p.payload as Record<string, unknown>;
  if (p.action === "sanction.permanent_ban") {
    await applySanction(staff, { organizationId: String(payload.organizationId), kind: "banned", reason: String(payload.reason), expiresAt: null });
    return "Bannissement définitif appliqué.";
  }
  if (p.action === "feature.global_readonly") {
    await setFeatureFlag(staff, "global_readonly", true, (payload.message as string) || null, { pending_id: id, requested_by: p.requested_by });
    return "Lecture seule générale activée.";
  }
  throw new StaffError("Type de demande inconnu.");
}
