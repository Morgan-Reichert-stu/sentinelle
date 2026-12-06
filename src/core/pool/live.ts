import "server-only";
import { DISPLAY_ORDER, PROPOSAL_LABELS, publicText, type ProposalDraft } from "@/ai/pool/plan";
import { buildScenarioMail, type Scenario } from "@/core/demo/scenarios";
import { publishEvent } from "@/core/events/bus";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

/**
 * PAGE PUBLIQUE « AGENTS EN DIRECT » (démo uniquement, sans connexion).
 * Ne lit et n'écrit QUE dans l'entreprise fictive de démonstration (Nova Services),
 * toujours filtrée par organization_id (client service_role).
 * Rien de sensible : IBAN masqués, aucune adresse mail, aucun numéro de téléphone.
 */

/** Entreprise fictive de démonstration créée par `pnpm seed` (slug fixe). */
export const DEMO_ORG_SLUG = "nova-services";

export async function demoOrganization() {
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("id, name, email_domains").eq("slug", DEMO_ORG_SLUG).maybeSingle();
  if (!org) return null;
  // Destinataire : le membre relié au compte de démonstration (celui qui a un compte)
  const { data: recipient } = await db.from("organization_members").select("full_name, email").eq("organization_id", org.id).not("user_id", "is", null).eq("is_active", true).order("created_at").limit(1).maybeSingle();
  return { id: org.id, name: org.name, emailDomains: org.email_domains, recipient: recipient ?? { full_name: "Julien Moreau", email: `contact@${org.email_domains[0] ?? "exemple.fr"}` } };
}

export type LiveSnapshot = Awaited<ReturnType<typeof liveSnapshot>>;

export async function liveSnapshot(investigationId?: string | null) {
  const db = createAdminClient();
  const org = await demoOrganization();
  if (!org) return { company: null, agents: [], current: null, recent: [] };

  const { data: agentRows } = await db.from("agents").select("code, name, role, is_enabled");
  const agents = DISPLAY_ORDER.map((code) => agentRows?.find((a) => a.code === code)).filter((a): a is NonNullable<typeof a> => !!a);

  // Dernières enquêtes menées par le pool (celles qui ont des tâches d'agents)
  const { data: pooled } = await db.from("agent_tasks").select("investigation_id, created_at").eq("organization_id", org.id).eq("agent_code", "leader").eq("kind", "coordinate").order("created_at", { ascending: false }).limit(8);
  const ids = [...new Set((pooled ?? []).map((p) => p.investigation_id).filter((x): x is string => !!x))];
  const { data: invs } = ids.length
    ? await db.from("investigations").select("id, status, risk_score, risk_level, started_at, attack_type_id, entity_type").eq("organization_id", org.id).in("id", ids)
    : { data: [] };
  const recent = ids.map((id) => invs?.find((i) => i.id === id)).filter((i): i is NonNullable<typeof i> => !!i);

  const currentId = investigationId && ids.includes(investigationId) ? investigationId : recent[0]?.id;
  if (!currentId) return { company: { name: org.name }, agents, current: null, recent: [] };

  const { data: tasks } = await db
    .from("agent_tasks")
    .select("id, agent_code, kind, status, attempts, max_attempts, created_at, started_at, finished_at, last_error")
    .eq("investigation_id", currentId)
    .eq("organization_id", org.id)
    .order("created_at");
  const taskIds = (tasks ?? []).map((t) => t.id);
  const [{ data: inv }, { data: runs }, { data: steps }, { data: proposals }, { data: alert }] = await Promise.all([
    db.from("investigations").select("id, status, risk_score, risk_level, novelty, pressure, stakes, summary, recommendation, attack_type_id, started_at, completed_at, entity_type, entity_id").eq("id", currentId).eq("organization_id", org.id).single(),
    taskIds.length
      ? db.from("agent_runs").select("id, agent_code, status, model, input_tokens, output_tokens, started_at, finished_at").eq("organization_id", org.id).in("task_id", taskIds).order("started_at")
      : Promise.resolve({ data: [] as never[] }),
    db.from("investigation_steps").select("id, agent, tool, label, outcome, dimension, weight, created_at").eq("investigation_id", currentId).eq("organization_id", org.id).order("id"),
    db.from("agent_proposals").select("id, action, status, reason, created_at").eq("investigation_id", currentId).eq("organization_id", org.id).order("created_at"),
    db.from("alerts").select("id, level, title, status").eq("investigation_id", currentId).eq("organization_id", org.id).maybeSingle(),
  ]);

  // Appels d'outils par agent (refusés compris)
  const runIds = (runs ?? []).map((r) => r.id);
  const { data: toolCalls } = runIds.length ? await db.from("agent_tool_calls").select("run_id, tool_code, status").eq("organization_id", org.id).in("run_id", runIds) : { data: [] };
  const agentOfRun = new Map((runs ?? []).map((r) => [r.id, r.agent_code]));

  // Titre : sujet du mail analysé (texte public)
  let title = "Analyse";
  if (inv?.entity_type === "email") {
    const { data: mail } = await db.from("emails").select("subject, from_name").eq("id", inv.entity_id!).eq("organization_id", org.id).maybeSingle();
    if (mail) title = `Mail « ${mail.subject} » — de ${mail.from_name ?? "expéditeur inconnu"}`;
  }
  const attack = inv?.attack_type_id ? (await db.from("attack_types").select("id, name_fr, family").eq("id", inv.attack_type_id).maybeSingle()).data : null;

  return {
    company: { name: org.name },
    agents,
    current: inv && {
      id: inv.id,
      title: publicText(title),
      status: inv.status,
      score: inv.risk_score,
      level: inv.risk_level,
      dimensions: { novelty: inv.novelty, pressure: inv.pressure, stakes: inv.stakes },
      summary: publicText(inv.summary),
      recommendation: publicText(inv.recommendation),
      attack,
      startedAt: inv.started_at,
      completedAt: inv.completed_at,
      tasks: (tasks ?? []).map((t) => ({ ...t, last_error: t.last_error ? "Échec de la tâche" : null })),
      runs: runs ?? [],
      steps: (steps ?? []).map((s) => ({ ...s, label: publicText(s.label)! })),
      toolCalls: (toolCalls ?? []).map((c) => ({ agent: agentOfRun.get(c.run_id) ?? "?", tool: c.tool_code, status: c.status })),
      proposals: (proposals ?? []).map((p) => ({ ...p, label: PROPOSAL_LABELS[p.action as ProposalDraft["action"]] ?? p.action, reason: publicText(p.reason) })),
      alert: alert ? { level: alert.level, title: publicText(alert.title), status: alert.status } : null,
    },
    recent: recent.map((r) => ({ id: r.id, status: r.status, score: r.risk_score, level: r.risk_level, startedAt: r.started_at, attackTypeId: r.attack_type_id })),
  };
}

/** Lance un scénario sur l'entreprise de démonstration : un vrai mail, une vraie analyse par le pool. */
export async function launchScenario(scenario: Scenario) {
  const db = createAdminClient();
  const org = await demoOrganization();
  if (!org) throw new Error("Entreprise de démonstration introuvable (lancez pnpm seed).");

  const [{ data: suppliers }, { data: members }, { data: rels }] = await Promise.all([
    db.from("counterparties").select("id, name, email_domains, contacts(full_name, email)").eq("organization_id", org.id).eq("kind", "supplier"),
    db.from("organization_members").select("full_name, role").eq("organization_id", org.id),
    db.from("org_relationships").select("customer_counterparty_id").eq("customer_org_id", org.id).eq("status", "active"),
  ]);
  const networked = new Set((rels ?? []).map((r) => r.customer_counterparty_id));
  const usable = (suppliers ?? []).filter((s) => s.email_domains.length && s.contacts.length);
  const preferred = usable.filter((s) => networked.has(s.id));
  const pick = preferred.length ? preferred : usable;
  const supplier = pick[Math.floor(Math.random() * pick.length)] ?? null;
  const boss = (members ?? []).find((m) => m.role === "owner") ?? null;

  const mail = buildScenarioMail({ scenario, supplier, boss, recipientFirstName: org.recipient.full_name.split(" ")[0], orgEmailDomains: org.emailDomains });
  const { data: email, error } = await db
    .from("emails")
    .insert({ organization_id: org.id, to_addresses: [org.recipient.email], is_read: false, ...mail, headers: mail.headers as NonNullable<Json> })
    .select("id")
    .single();
  if (error || !email) throw new Error(`Simulation impossible : ${error?.message}`);

  // Heure de lancement (horloge serveur) : la page attend une enquête commencée après
  const launchedAt = new Date().toISOString();
  const eventId = await publishEvent({ type: "mail.received", organizationId: org.id, sourceModule: "mail", entityType: "email", entityId: email.id, payload: { emailId: email.id } });
  return { emailId: email.id, eventId, launchedAt };
}
