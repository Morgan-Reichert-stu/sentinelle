"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/core/admin/platform";
import { LOCKED_AGENTS } from "@/core/admin/schema";
import { audit } from "@/core/audit/log";
import { createAdminClient } from "@/lib/supabase/admin";

type State = { error?: string; ok?: string } | undefined;

/** Met un agent en service ou à l'arrêt, pour toute la plateforme. Tracé dans le journal d'audit. */
export async function setAgentEnabled(_: State, form: FormData): Promise<State> {
  const session = await requireSuperAdmin();
  const code = String(form.get("code") ?? "");
  const enable = form.get("enable") === "1";
  if (!/^[a-z_]{2,40}$/.test(code)) return { error: "Agent inconnu." };
  if (!enable && LOCKED_AGENTS.includes(code)) return { error: "Le chef d'orchestre ne peut pas être arrêté : sans lui, aucune analyse ne démarre." };
  const db = createAdminClient();
  const { data } = await db.from("agents").update({ is_enabled: enable }).eq("code", code).select("code, name").maybeSingle();
  if (!data) return { error: "Agent inconnu." };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: enable ? "admin.agent_enabled" : "admin.agent_disabled", entityType: "agent", metadata: { agent: code } });
  revalidatePath("/admin/agents");
  return { ok: enable ? `${data.name} : en service.` : `${data.name} : à l'arrêt. Les analyses concernées seront signalées comme incomplètes à une personne.` };
}

/** Active ou suspend une source de la veille. */
export async function setWatchSourceEnabled(_: State, form: FormData): Promise<State> {
  const session = await requireSuperAdmin();
  const code = String(form.get("code") ?? "");
  const enable = form.get("enable") === "1";
  const db = createAdminClient();
  const { data } = await db.from("threat_watch_sources").update({ is_enabled: enable }).eq("code", code).select("name").maybeSingle();
  if (!data) return { error: "Source inconnue." };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: enable ? "admin.watch_source_enabled" : "admin.watch_source_disabled", entityType: "threat_watch_source", metadata: { source: code } });
  revalidatePath("/admin");
  return { ok: enable ? `${data.name} : suivie.` : `${data.name} : suspendue.` };
}
