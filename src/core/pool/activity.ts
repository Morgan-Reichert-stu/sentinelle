import "server-only";
import { PROPOSAL_LABELS } from "@/ai/pool/plan";
import { createAdminClient } from "@/lib/supabase/admin";
import { alertItem, describeAudit, mergeActivity, proposalItem, stepItem, toolItem, type ActivityItem } from "./activity-model";

/**
 * Activité des agents POUR UNE ENTREPRISE (toujours filtrée par organization_id : client service_role,
 * nécessaire car les appels d'outils ne sont pas lisibles directement par les membres).
 */
const AUDIT_ACTIONS = ["agent.notify_member", "agent.call_member", "alert.out_of_band_sent", "alert.call_placed", "alert.call_escalated", "alert.call_acknowledged", "assistant.message"];

export async function agentActivity(organizationId: string) {
  const db = createAdminClient();
  const org = organizationId;
  const [steps, calls, props, alerts, logs, runs, agents] = await Promise.all([
    db.from("investigation_steps").select("id, agent, tool, label, outcome, created_at").eq("organization_id", org).order("created_at", { ascending: false }).limit(60),
    db.from("agent_tool_calls").select("id, run_id, tool_code, status, result_summary, duration_ms, called_at").eq("organization_id", org).order("called_at", { ascending: false }).limit(60),
    db.from("agent_proposals").select("id, run_id, action, reason, status, created_at").eq("organization_id", org).order("created_at", { ascending: false }).limit(30),
    db.from("alerts").select("id, title, level, created_at").eq("organization_id", org).order("created_at", { ascending: false }).limit(30),
    db.from("audit_logs").select("id, action, metadata, created_at").eq("organization_id", org).in("action", AUDIT_ACTIONS).order("created_at", { ascending: false }).limit(40),
    db.from("agent_runs").select("id, agent_code, status, started_at, finished_at").eq("organization_id", org).order("started_at", { ascending: false }).limit(200),
    db.from("agents").select("code, is_enabled").order("code"),
  ]);
  const runAgent = new Map((runs.data ?? []).map((r) => [r.id, r.agent_code]));
  const notifications: ActivityItem[] = (logs.data ?? []).flatMap((l) => {
    const d = describeAudit(l.action, l.metadata as Record<string, unknown> | null);
    return d ? [{ id: `log-${l.id}`, at: l.created_at, kind: "notification" as const, link: null, ...d }] : [];
  });
  const items = mergeActivity([
    notifications,
    (alerts.data ?? []).map(alertItem),
    (props.data ?? []).map((p) => proposalItem(p, PROPOSAL_LABELS[p.action as keyof typeof PROPOSAL_LABELS] ?? p.action, p.run_id ? runAgent.get(p.run_id) ?? null : null)),
    (steps.data ?? []).map(stepItem),
    (calls.data ?? []).map((c) => toolItem(c, runAgent.get(c.run_id) ?? null)),
  ]);
  // État de chaque agent : en cours si un passage n'est pas terminé depuis moins de 2 minutes
  const fresh = Date.now() - 120_000;
  const state = (agents.data ?? []).map((a) => {
    const mine = (runs.data ?? []).filter((r) => r.agent_code === a.code);
    const running = mine.some((r) => r.status === "running" && new Date(r.started_at).getTime() > fresh);
    return { code: a.code, enabled: a.is_enabled, running, lastAt: mine[0]?.started_at ?? null };
  });
  return { items, agents: state, pending: (props.data ?? []).filter((p) => p.status === "proposed").length, now: new Date().toISOString() };
}
