"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { DEFAULT_RULES } from "@/ai/rules/defaults";
import { VIGILANCE } from "@/ai/vigilance";
import { createClient } from "@/lib/supabase/server";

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
