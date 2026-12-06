import "server-only";
import { notFound } from "next/navigation";
import { AGENT_LABELS } from "@/ai/pool/plan";
import { getSession } from "@/core/auth/session";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildAgentSchema, isFailure, isSuperAdminEmail } from "./schema";

/**
 * ADMINISTRATION DE LA PLATEFORME — réservée aux adresses de SUPER_ADMIN_EMAILS.
 * Vue de TOUTES les entreprises : uniquement des compteurs (jamais un mail, un IBAN, un montant
 * ni le contenu d'une alerte). Pour les autres, la page n'existe pas (404).
 */
export const isSuperAdmin = (email: string | null | undefined) => isSuperAdminEmail(email, env.SUPER_ADMIN_EMAILS);

export async function requireSuperAdmin() {
  const session = await getSession();
  if (!isSuperAdmin(session.email)) notFound();
  return session;
}

const since = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;

export async function platformOverview() {
  const db = createAdminClient();
  const d30 = since(30);
  const head = { count: "exact" as const, head: true };
  const [orgs, members, alerts, runs, sources, investigations, events, proposals, queued, running, dead, failed, watchNew, watchTotal] = await Promise.all([
    db.from("organizations").select("id, name, slug, kind, certification_level, created_at").order("created_at"),
    db.from("organization_members").select("organization_id").eq("is_active", true).limit(20000),
    db.from("alerts").select("organization_id, level").eq("status", "open").limit(20000),
    db.from("agent_runs").select("organization_id, agent_code, status, input_tokens, output_tokens, cost_eur").gte("started_at", d30).limit(20000),
    db.from("threat_watch_sources").select("code, name, publisher, is_enabled, last_run_at, last_status, last_item_count").order("code"),
    count(db.from("investigations").select("id", head).gte("started_at", d30)),
    count(db.from("events").select("id", head).gte("created_at", d30)),
    count(db.from("agent_proposals").select("id", head).eq("status", "proposed")),
    count(db.from("agent_tasks").select("id", head).eq("status", "queued")),
    count(db.from("agent_tasks").select("id", head).eq("status", "running")),
    count(db.from("agent_tasks").select("id", head).eq("status", "dead")),
    count(db.from("agent_tasks").select("id", head).eq("status", "failed")),
    count(db.from("threat_watch_items").select("id", head).eq("status", "candidate")),
    count(db.from("threat_watch_items").select("id", head)),
  ]);
  const tally = <T,>(rows: T[] | null, key: (r: T) => string) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
    return m;
  };
  const memberCount = tally(members.data, (r) => r.organization_id);
  const openCount = tally(alerts.data, (r) => r.organization_id);
  const severe = tally((alerts.data ?? []).filter((a) => a.level === "high" || a.level === "critical"), (r) => r.organization_id);
  const runCount = tally(runs.data, (r) => r.organization_id);
  const tokens = new Map<string, number>();
  for (const r of runs.data ?? []) tokens.set(r.organization_id, (tokens.get(r.organization_id) ?? 0) + (r.input_tokens ?? 0) + (r.output_tokens ?? 0));
  const allRuns = runs.data ?? [];

  return {
    companies: (orgs.data ?? []).map((o) => ({
      id: o.id, name: o.name, slug: o.slug, kind: o.kind, level: o.certification_level ?? 0, createdAt: o.created_at,
      members: memberCount.get(o.id) ?? 0, openAlerts: openCount.get(o.id) ?? 0, severeAlerts: severe.get(o.id) ?? 0, runs: runCount.get(o.id) ?? 0, tokens: tokens.get(o.id) ?? 0,
    })),
    totals: {
      companies: orgs.data?.length ?? 0,
      members: members.data?.length ?? 0,
      openAlerts: alerts.data?.length ?? 0,
      severeAlerts: (alerts.data ?? []).filter((a) => a.level === "high" || a.level === "critical").length,
      events, investigations, proposals,
      runs: allRuns.length,
      runFailures: allRuns.filter((r) => isFailure(r.status)).length,
      tokens: allRuns.reduce((n, r) => n + (r.input_tokens ?? 0) + (r.output_tokens ?? 0), 0),
      costEur: allRuns.reduce((n, r) => n + Number(r.cost_eur ?? 0), 0),
    },
    queue: { queued, running, dead, failed },
    watch: { sources: sources.data ?? [], toQualify: watchNew, total: watchTotal },
    // État des branchements : configuré ou non, jamais la valeur
    services: [
      { name: "Claude (explications, assistant, agents)", on: !!env.ANTHROPIC_API_KEY, detail: env.ANTHROPIC_API_KEY ? env.AI_MODEL : "textes de secours" },
      { name: "Pool d'agents", on: env.AGENT_POOL, detail: env.AGENT_POOL ? "actif" : "ancien moteur" },
      { name: "Téléphonie", on: env.TELEPHONY_PROVIDER === "telnyx" ? !!(env.TELNYX_API_KEY && env.TELNYX_FROM) : !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_FROM), detail: env.TELEPHONY_PROVIDER },
      { name: "Gmail", on: !!env.GOOGLE_CLIENT_ID, detail: env.GOOGLE_CLIENT_ID ? "connecteur réel" : "non configuré" },
      { name: "Adresse publique", on: !!env.PUBLIC_APP_URL, detail: env.PUBLIC_APP_URL ? new URL(env.PUBLIC_APP_URL).host : "aucune" },
      { name: "Mode démonstration", on: env.DEMO_MODE, detail: env.DEMO_MODE ? "données simulées étiquetées" : "production" },
    ],
  };
}

const AGENT_TABLES = ["agent_tasks", "agent_runs", "agent_tool_calls", "agent_proposals", "agent_prompts", "agent_tools", "agent_tool_grants", "agent_memory", "agent_knowledge", "org_agent_settings", "attack_types", "signal_catalog", "control_catalog", "threat_watch_items"] as const;

export async function agentSchema() {
  const db = createAdminClient();
  const head = { count: "exact" as const, head: true };
  const [agents, tools, grants, prompts, runs, lastRuns, ...counts] = await Promise.all([
    db.from("agents").select("code, name, is_enabled, can_propose, handles").order("code"),
    db.from("agent_tools").select("code, kind, reads, writes, description").order("code"),
    db.from("agent_tool_grants").select("agent_code, tool_code"),
    db.from("agent_prompts").select("agent_code, version, is_current, created_at"),
    db.from("agent_runs").select("agent_code, status, input_tokens, output_tokens").gte("started_at", since(30)).limit(20000),
    db.from("agent_runs").select("agent_code, status, error, started_at").in("status", ["error", "refused"]).order("started_at", { ascending: false }).limit(8),
    ...AGENT_TABLES.map((t) => count(db.from(t).select("*", head))),
  ]);
  const labels = Object.fromEntries(Object.entries(AGENT_LABELS).map(([k, v]) => [k, v.name]));
  return {
    nodes: buildAgentSchema(agents.data ?? [], tools.data ?? [], grants.data ?? [], prompts.data ?? [], runs.data ?? [], labels),
    tools: tools.data ?? [],
    failures: lastRuns.data ?? [],
    tables: Object.fromEntries(AGENT_TABLES.map((t, i) => [t, counts[i] as number])) as Record<(typeof AGENT_TABLES)[number], number>,
  };
}
