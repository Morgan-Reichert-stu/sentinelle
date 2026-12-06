"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { DEFAULT_RULES } from "@/ai/rules/defaults";
import { VIGILANCE } from "@/ai/vigilance";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type RuleState = { error?: string; ok?: string } | undefined;

/** Change le niveau de vigilance (seuil d'alerte) de l'entreprise. */
export async function setVigilance(_: RuleState, form: FormData): Promise<RuleState> {
  const session = await requirePermission("rules.manage");
  const level = VIGILANCE.find((v) => v.id === form.get("level"));
  if (!level) return { error: "Niveau inconnu." };
  const supabase = await createClient();
  const { error } = await supabase.from("organizations").update({ alert_threshold: level.threshold }).eq("id", session.organization.id);
  if (error) return { error: "Enregistrement impossible." };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "rules.vigilance_changed", metadata: { level: level.id, threshold: level.threshold } });
  revalidatePath("/rules");
  return { ok: `Vigilance « ${level.label} » : alerte à partir de ${level.threshold}/100.` };
}

/** Active ou désactive une règle pour l'entreprise (les autres réglages restent ceux par défaut). */
export async function toggleRule(form: FormData) {
  const session = await requirePermission("rules.manage");
  const code = z.string().parse(form.get("code"));
  const enabled = form.get("enabled") === "true";
  const base = DEFAULT_RULES.find((r) => r.code === code);
  if (!base) return;
  const supabase = await createClient();
  const { data: existing } = await supabase.from("rules").select("weight, params").eq("organization_id", session.organization.id).eq("code", code).maybeSingle();
  await supabase.from("rules").upsert(
    {
      organization_id: session.organization.id,
      code,
      name: base.name,
      description: base.description,
      dimension: base.dimension,
      weight: existing?.weight ?? base.weight,
      params: existing?.params ?? base.params ?? {},
      is_enabled: enabled,
    },
    { onConflict: "organization_id,code" },
  );
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: enabled ? "rules.enabled" : "rules.disabled", metadata: { code } });
  revalidatePath("/rules");
}

/**
 * ENTRAÎNEMENT DE L'AGENT, à la demande : il apprend des décisions passées et PROPOSE des réglages.
 * Rien n'est appliqué sans une décision ci-dessous (acceptSuggestion / dismissSuggestion).
 */
export async function runTraining(_: RuleState): Promise<RuleState> {
  const session = await requirePermission("rules.manage");
  try {
    const { trainAgent } = await import("@/ai/training/train");
    const r = await trainAgent(session.organization.id, session.userId);
    await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "agent.trained", metadata: { engine: r.engine, positives: r.positives, negatives: r.negatives, proposals: r.proposals } });
    revalidatePath("/rules");
    return { ok: r.proposals ? `${r.proposals} proposition${r.proposals > 1 ? "s" : ""} de réglage à examiner.` : "Entraînement terminé : rien à changer pour l'instant." };
  } catch {
    return { error: "L'entraînement n'a pas pu aboutir. Réessayez dans un instant." };
  }
}

export async function decideSuggestion(form: FormData) {
  const session = await requirePermission("rules.manage");
  const id = z.string().uuid().parse(form.get("id"));
  const accept = form.get("decision") === "accept";
  const db = createAdminClient();
  const { data: s } = await db.from("rule_suggestions").select("*").eq("id", id).eq("organization_id", session.organization.id).eq("status", "proposed").maybeSingle();
  if (!s) return;
  if (accept && s.kind === "threshold" && s.suggested_value != null) {
    await db.from("organizations").update({ alert_threshold: Math.max(15, Math.min(70, s.suggested_value)) }).eq("id", session.organization.id);
  } else if (accept && (s.kind === "weight" || s.kind === "disable") && s.rule_code) {
    const base = DEFAULT_RULES.find((r) => r.code === s.rule_code);
    if (base) {
      const { data: existing } = await db.from("rules").select("weight, params, is_enabled").eq("organization_id", session.organization.id).eq("code", s.rule_code).maybeSingle();
      await db.from("rules").upsert(
        {
          organization_id: session.organization.id,
          code: base.code,
          name: base.name,
          description: base.description,
          dimension: base.dimension,
          weight: s.kind === "weight" ? Math.max(0, Math.min(100, s.suggested_value ?? base.weight)) : existing?.weight ?? base.weight,
          params: existing?.params ?? base.params ?? {},
          is_enabled: s.kind === "disable" ? false : existing?.is_enabled ?? true,
        },
        { onConflict: "organization_id,code" },
      );
    }
  }
  await db.from("rule_suggestions").update({ status: accept && s.kind !== "idea" ? "applied" : "dismissed", decided_by: session.userId, decided_at: new Date().toISOString() }).eq("id", id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: accept ? "agent.suggestion_applied" : "agent.suggestion_dismissed", metadata: { kind: s.kind, rule: s.rule_code, from: s.current_value, to: s.suggested_value } });
  revalidatePath("/rules");
}
