import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { explainWithClaude, explainWithTemplate, pickCallbackContact, type Callback } from "@/ai/agents/investigator";
import { secondOpinion } from "@/ai/agents/reviewer";
import type { AiContext } from "@/ai/core/context";
import type { RuleSet } from "@/ai/rules/engine";
import { computeRisk, LEVEL_LABELS } from "@/ai/scoring";
import { TOOLS, type Tool } from "@/ai/tools";
import type { Finding, Signal, Situation } from "@/ai/types";
import { contextAge, refreshClientContext } from "@/core/context/build";
import { situationQuery } from "@/core/context/compose";
import { searchClientContext, type ContextHit } from "@/core/context/search";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json, Tables } from "@/lib/supabase/database.types";
import {
  AGENT_LABELS,
  candidateAttacks,
  chooseProposals,
  inferAttackType,
  planSpecialists,
  PROPOSAL_LABELS,
  TOOL_OWNER,
  type AgentCode,
  type Specialist,
} from "./plan";

/**
 * POOL D'AGENTS — exécution d'une enquête par 7 agents qui se passent le relais
 * via la vraie file de travail (agent_tasks) :
 *
 *   leader (prise en charge) → triage → spécialistes (mail, identité, paiement)
 *   → leader (relais) → reviewer (score des règles, type d'attaque, propositions)
 *   → assistant (explication) → leader (clôture)
 *
 * - Chaque tâche = une exécution tracée (agent_runs) ; chaque outil = un appel tracé
 *   (agent_tool_calls), REFUSÉ s'il n'est pas autorisé (agent_tool_grants).
 * - Les constats restent dans investigation_steps (trace visible en direct), avec agent_run_id.
 * - Le score est la formule déterministe : aucun agent ne peut le modifier.
 * - Échec = fermé : une tâche « dead » rend l'analyse incomplète et l'orchestrateur
 *   crée alors une alerte pour qu'une personne vérifie.
 */

export type PoolOptions = {
  /** Remplace les outils d'analyse (tests). */
  tools?: Tool[];
  /** Agents qui échouent volontairement à chaque essai (tests de l'échec fermé). */
  failAgents?: AgentCode[];
  /** Nom du worker (traces). */
  worker?: string;
  /** Pause avant chaque tâche, pour l'effet « en direct » (ms). */
  taskDelayMs?: number;
};

export type PoolResult = {
  findings: Finding[];
  risk: ReturnType<typeof computeRisk>;
  callback: Callback;
  summary: string;
  recommendation: string;
  engine: "llm" | "template";
  attackTypeId: string | null;
  proposalIds: string[];
  incomplete: boolean;
  deadTasks: number;
};

type Task = Tables<"agent_tasks">;
type StepWriter = (agent: AgentCode, runId: string, finding: Finding) => Promise<void>;

/** Au-delà, le contexte client est reconstruit avant l'analyse. */
const CONTEXT_MAX_AGE_MS = 24 * 3600_000;

const narration = (tool: string, label: string, detail: Record<string, unknown> = {}): Finding => ({
  code: `pool.${tool}`,
  label,
  outcome: "info",
  tool,
  dimension: null,
  weight: 0,
  detail,
});

export async function runAgentPool(input: {
  organizationId: string;
  eventId: string;
  investigationId: string;
  ai: AiContext;
  rules: RuleSet;
  situation: Situation;
  model: string;
  writeStep: StepWriter;
  options?: PoolOptions;
}): Promise<PoolResult> {
  const { organizationId, eventId, investigationId, ai, rules, situation, model, writeStep } = input;
  const options = input.options ?? {};
  const tools = options.tools ?? TOOLS;
  const worker = options.worker ?? `pool-${process.pid}-${randomUUID().slice(0, 8)}`;
  const db = createAdminClient();

  // Autorisations et agents actifs : lus en base, appliqués à chaque appel d'outil
  const [{ data: grantRows }, { data: agentRows }, { data: settings }] = await Promise.all([
    db.from("agent_tool_grants").select("agent_code, tool_code"),
    db.from("agents").select("code, name, is_enabled, can_propose"),
    db.from("org_agent_settings").select("agent_code, is_enabled").eq("organization_id", organizationId),
  ]);
  const grants = new Map<string, Set<string>>();
  for (const g of grantRows ?? []) {
    if (!grants.has(g.agent_code)) grants.set(g.agent_code, new Set());
    grants.get(g.agent_code)!.add(g.tool_code);
  }
  const disabledForOrg = new Set((settings ?? []).filter((s) => !s.is_enabled).map((s) => s.agent_code));
  const agents = new Map((agentRows ?? []).map((a) => [a.code, { ...a, is_enabled: a.is_enabled && !disabledForOrg.has(a.code) }]));
  const enabled = (code: AgentCode) => agents.get(code)?.is_enabled ?? false;

  // État partagé de l'enquête (en mémoire de ce worker : les tâches sont prises par enquête)
  const state = {
    findings: [] as Finding[],
    risk: computeRisk([]),
    callback: { contact: null, member: null } as Callback,
    explanation: null as { summary: string; recommendation: string; engine: "llm" | "template" } | null,
    attackTypeId: null as string | null,
    proposalIds: [] as string[],
    context: [] as ContextHit[],
  };
  let priority = 1000;
  const runTokens = new Map<string, { input: number; output: number }>();

  // --- Outils et traces -------------------------------------------------------
  async function toolCall<T>(agent: AgentCode, runId: string, tool: string, args: Record<string, unknown>, fn: () => Promise<T>, summarize: (r: T) => string) {
    const base = { organization_id: organizationId, run_id: runId, tool_code: tool, arguments: args as NonNullable<Json> };
    if (!grants.get(agent)?.has(tool)) {
      await db.from("agent_tool_calls").insert({ ...base, status: "denied", result_summary: `Outil non autorisé pour ${agent}` });
      return { ok: false as const, denied: true as const };
    }
    const t0 = Date.now();
    try {
      const result = await fn();
      await db.from("agent_tool_calls").insert({ ...base, status: "ok", result_summary: summarize(result).slice(0, 300), duration_ms: Date.now() - t0 });
      return { ok: true as const, result };
    } catch (e) {
      await db.from("agent_tool_calls").insert({ ...base, status: "error", result_summary: (e as Error).message.slice(0, 300), duration_ms: Date.now() - t0 });
      throw e;
    }
  }

  /** Écrit une étape visible, seulement si l'agent a l'outil add_step. */
  async function step(agent: AgentCode, runId: string, f: Finding) {
    if (!grants.get(agent)?.has("add_step")) return;
    await writeStep(agent, runId, f);
  }

  async function openTask(by: AgentCode, byRunId: string | null, agent: AgentCode, kind: string, parentTaskId: string | null, taskInput: Record<string, unknown> = {}) {
    const insert = async () => {
      const { error } = await db.from("agent_tasks").insert({
        organization_id: organizationId,
        agent_code: agent,
        kind,
        event_id: eventId,
        investigation_id: investigationId,
        parent_task_id: parentTaskId,
        input: { entity_type: situation.entityType, entity_id: situation.entityId, ...taskInput } as NonNullable<Json>,
        priority: priority--,
        idempotency_key: `${investigationId}:${agent}:${kind}`,
      });
      // Déjà ouverte (rejeu) : rien à faire, la file reste idempotente
      if (error && error.code !== "23505") throw new Error(`Ouverture de tâche impossible : ${error.message}`);
      return agent;
    };
    if (!byRunId) return insert();
    const r = await toolCall(by, byRunId, "open_task", { agent_code: agent, kind }, insert, (a) => `Tâche confiée à ${a}`);
    return r.ok ? r.result : null;
  }

  // --- Ce que fait chaque agent ----------------------------------------------
  const delay = (ms: number) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());

  async function runSpecialist(agent: Specialist, runId: string) {
    const mine = tools.filter((t) => TOOL_OWNER[t.name] === agent && t.appliesTo(situation));
    if (!mine.length) {
      await step(agent, runId, narration(agent, `${AGENT_LABELS[agent].name} : rien à vérifier pour cette situation`));
      return { tools: 0, findings: 0 };
    }
    let count = 0;
    for (const tool of mine) {
      let signals: Signal[];
      try {
        const r = await toolCall(agent, runId, tool.name, { entity_type: situation.entityType, entity_id: situation.entityId }, () => tool.run({ ai, rules, situation }), (s) => {
          const risks = s.filter((x) => x.outcome === "risk").length;
          return `${s.length} constat(s), dont ${risks} à risque`;
        });
        if (!r.ok) {
          signals = [{ code: `${tool.name}.denied`, outcome: "info", label: `${tool.label} : outil non autorisé pour cet agent` }];
        } else signals = r.result;
      } catch (e) {
        // Même règle que l'enquêteur classique : un outil en panne n'arrête pas l'analyse
        console.error(`[pool] outil ${tool.name} en échec`, e);
        signals = [{ code: `${tool.name}.error`, outcome: "info", label: `${tool.label} : vérification indisponible` }];
      }
      for (const s of signals) {
        const f = rules.evaluate(tool.name, s);
        state.findings.push(f);
        await step(agent, runId, f);
        count++;
      }
    }
    return { tools: mine.length, findings: count };
  }

  const handlers: Record<AgentCode, (task: Task, runId: string) => Promise<Record<string, unknown>>> = {
    async leader(task, runId) {
      if (task.kind === "coordinate") {
        await toolCall("leader", runId, "read_event", { event_id: eventId }, async () => situation.kind, (k) => `Situation : ${k}`);
        await step("leader", runId, narration("leader", `Chef d'orchestre : prise en charge — ${situation.title}`));
        // Contexte client : reconstruit s'il date de plus d'un jour (consulté plus loin, une fois le tiers identifié)
        try {
          const age = await contextAge(organizationId);
          if (age === null || age > CONTEXT_MAX_AGE_MS) {
            const built = await toolCall("leader", runId, "build_client_context", { organization_id: organizationId }, () => refreshClientContext(organizationId), (r) => `${r.chunks} fiche(s) de contexte`);
            if (built.ok) await step("leader", runId, narration("leader", `Chef d'orchestre : contexte de l'entreprise mis à jour (${built.result.chunks} fiches)`));
          }
        } catch (e) {
          // Le contexte aide, il n'est pas indispensable : son absence n'arrête jamais l'analyse
          console.error("[pool] contexte client indisponible", (e as Error).message);
        }
        const opened = enabled("triage") ? await openTask("leader", runId, "triage", "sort", task.id) : null;
        return { opened: opened ? ["triage"] : [] };
      }
      if (task.kind === "handoff") {
        const nRisk = state.findings.filter((f) => f.outcome === "risk").length;
        // Contexte client, maintenant que les spécialistes ont identifié le tiers et les signaux.
        // Il éclaire la relecture et l'explication ; il ne change jamais le score (les règles décident).
        try {
          const query = situationQuery({
            kind: situation.kind,
            counterpartyName: situation.counterparty?.name ?? null,
            claimedMemberName: situation.claimedMember?.full_name ?? null,
            amount: situation.amount ?? (situation.payment ? Number(situation.payment.amount) : null),
            foreignIban: situation.identifiers.ibans.some((i) => !/^FR/i.test(i)),
            riskCodes: state.findings.filter((f) => f.outcome === "risk").map((f) => f.code),
          });
          const found = await toolCall("leader", runId, "search_client_context", { query }, () => searchClientContext(organizationId, query, 3), (h) => `${h.length} fiche(s) pertinente(s)`);
          if (found.ok && found.result.length) {
            state.context = found.result;
            await step("leader", runId, narration("leader", `Chef d'orchestre : contexte de l'entreprise — ${found.result.map((h) => h.title).join(", ")}`, { context: found.result.map((h) => ({ dimension: h.dimension, title: h.title })) }));
          }
        } catch (e) {
          console.error("[pool] recherche dans le contexte client impossible", (e as Error).message);
        }
        await step("leader", runId, narration("leader", `Chef d'orchestre : ${state.findings.length} constat(s) des spécialistes (${nRisk} à risque) — relecture demandée`));
        const opened: string[] = [];
        for (const a of ["reviewer", "assistant"] as const) if (enabled(a) && (await openTask("leader", runId, a, a === "reviewer" ? "review" : "explain", task.id))) opened.push(a);
        return { opened };
      }
      // close
      const dead = (task.input as { dead?: number })?.dead ?? 0;
      const label = dead
        ? `Chef d'orchestre : analyse incomplète (${dead} tâche(s) en échec) — une personne doit vérifier`
        : `Chef d'orchestre : analyse terminée — ${LEVEL_LABELS[state.risk.level]} (${state.risk.score}/100), ${state.proposalIds.length} proposition(s) à valider`;
      await step("leader", runId, { ...narration("leader", label), outcome: dead ? "risk" : "info" } as Finding);
      return { dead, score: state.risk.score };
    },

    async triage(task, runId) {
      const ids = candidateAttacks(situation.kind);
      const lib = await toolCall("triage", runId, "read_attack_library", { attack_ids: ids }, async () => {
        const { data } = await db.from("attack_types").select("id, name_fr").in("id", ids);
        return data ?? [];
      }, (rows) => `${rows.length} piste(s) d'attaque`);
      const names = lib.ok ? lib.result.map((r) => r.name_fr) : [];
      const plan = planSpecialists(situation.kind).filter((a) => enabled(a));
      const opened: string[] = [];
      for (const a of plan) if (await openTask("triage", runId, a, "analyse", task.id)) opened.push(a);
      await step("triage", runId, narration("triage", `Tri : ${opened.length} spécialiste(s) mobilisé(s)${names.length ? ` — pistes : ${names.slice(0, 3).join(", ")}` : ""}`, { candidates: ids, agents: opened }));
      return { candidates: ids, opened };
    },

    email_analyst: (_t, runId) => runSpecialist("email_analyst", runId),
    identity_verifier: (_t, runId) => runSpecialist("identity_verifier", runId),
    payment_guard: (_t, runId) => runSpecialist("payment_guard", runId),

    async reviewer(_task, runId) {
      // Les RÈGLES jugent : formule déterministe sur les constats des spécialistes
      state.risk = computeRisk(state.findings);
      const riskCodes = state.findings.filter((f) => f.outcome === "risk" && f.weight > 0).map((f) => f.code);
      state.attackTypeId = inferAttackType(situation.kind, riskCodes);
      const threshold = await ai.alertThreshold().catch(() => 40);
      const risky = state.risk.score >= threshold && state.risk.level !== "none";

      if (state.attackTypeId) {
        await toolCall("reviewer", runId, "set_summary", { investigation_id: investigationId, attack_type_id: state.attackTypeId }, async () => {
          await db.from("investigations").update({ attack_type_id: state.attackTypeId }).eq("id", investigationId).eq("organization_id", organizationId);
          return state.attackTypeId;
        }, (id) => `Type d'attaque : ${id}`);
      }
      const attackName = state.attackTypeId ? (await db.from("attack_types").select("name_fr").eq("id", state.attackTypeId).maybeSingle()).data?.name_fr : null;
      await step("reviewer", runId, narration("reviewer", `Relecture : ${riskCodes.length} signal(aux) retenu(s) par les règles — score ${state.risk.score}/100${attackName ? ` — piste : ${attackName}` : ""}`, { attack_type_id: state.attackTypeId, threshold }));

      // Second regard (Claude, si disponible) : cohérence du dossier. Ne change ni le score ni les propositions.
      const second = await secondOpinion({ kind: situation.kind, score: state.risk.score, level: state.risk.level, attack: attackName ?? null, findings: state.findings });
      if (second) {
        runTokens.set(runId, second.usage);
        await step("reviewer", runId, narration("reviewer", `Second regard : ${second.coherent ? "dossier cohérent" : "dossier à compléter"}${second.missing.length ? ` — à vérifier : ${second.missing.join(" ; ")}` : ""}. ${second.advice}`, { second_opinion: true, coherent: second.coherent }));
      }

      state.callback = await pickCallbackContact({ ai, situation });
      const drafts = chooseProposals({
        kind: situation.kind,
        entityType: situation.entityType,
        entityId: situation.entityId,
        risky,
        score: state.risk.score,
        callbackContactId: state.callback.contact?.id ?? null,
        callbackMemberId: state.callback.member?.id ?? null,
        callbackName: state.callback.contact?.full_name ?? state.callback.member?.full_name ?? null,
      });
      if (drafts.length && !agents.get("reviewer")?.can_propose) return { score: state.risk.score, proposals: 0 };
      for (const d of drafts) {
        const r = await toolCall("reviewer", runId, "propose_action", { action: d.action, entity_type: d.entityType, entity_id: d.entityId }, async () => {
          const binding = createHash("sha256").update(`${d.action}|${d.entityType}|${d.entityId}|${JSON.stringify(d.payload)}`).digest("hex");
          const { data, error } = await db
            .from("agent_proposals")
            .insert({ organization_id: organizationId, run_id: runId, investigation_id: investigationId, action: d.action, entity_type: d.entityType, entity_id: d.entityId, payload: d.payload, reason: d.reason, binding_hash: binding })
            .select("id")
            .single();
          if (error || !data) throw new Error(`Proposition impossible : ${error?.message}`);
          return data.id;
        }, () => PROPOSAL_LABELS[d.action]);
        if (r.ok) state.proposalIds.push(r.result);
      }
      if (drafts.length) await step("reviewer", runId, narration("reviewer", `À valider par une personne : ${drafts.map((d) => PROPOSAL_LABELS[d.action].toLowerCase()).join(", ")}`, { proposals: drafts.map((d) => d.action) }));
      return { score: state.risk.score, level: state.risk.level, attack_type_id: state.attackTypeId, proposals: state.proposalIds.length };
    },

    async assistant(_task, runId) {
      const cb = await toolCall("assistant", runId, "read_counterparty", { counterparty_id: situation.counterparty?.id ?? null }, () => pickCallbackContact({ ai, situation }), (c) => (c.contact || c.member ? "Contact de confiance trouvé" : "Aucun contact de confiance"));
      if (cb.ok) state.callback = cb.result;
      const llm = await explainWithClaude(situation, state.findings, state.risk, state.callback, state.context);
      if (llm) runTokens.set(runId, llm.usage);
      state.explanation = llm ?? explainWithTemplate(situation, state.findings, state.risk, state.callback);
      return { engine: state.explanation.engine, summary: state.explanation.summary };
    },
  };

  // --- Boucle : prendre une tâche de CETTE enquête, l'exécuter, recommencer ----
  async function execute(task: Task) {
    const agent = task.agent_code as AgentCode;
    const { data: run, error } = await db
      .from("agent_runs")
      .insert({ organization_id: organizationId, task_id: task.id, agent_code: agent, model, status: "running" })
      .select("id")
      .single();
    if (error || !run) throw new Error(`Exécution impossible à tracer : ${error?.message}`);
    await delay(options.taskDelayMs ?? 0);
    try {
      if (options.failAgents?.includes(agent)) throw new Error("Panne simulée (test de l'échec fermé)");
      const handler = handlers[agent];
      if (!handler) throw new Error(`Agent inconnu : ${agent}`);
      const output = await handler(task, run.id);
      const tokens = runTokens.get(run.id) ?? { input: 0, output: 0 };
      await db.from("agent_runs").update({ status: "ok", finished_at: new Date().toISOString(), input_tokens: tokens.input, output_tokens: tokens.output }).eq("id", run.id);
      await db
        .from("agent_tasks")
        .update({ status: "done", output: output as NonNullable<Json>, finished_at: new Date().toISOString(), locked_by: null, locked_until: null })
        .eq("id", task.id);
    } catch (e) {
      const message = (e as Error).message;
      console.error(`[pool] ${agent} en échec (essai ${task.attempts}/${task.max_attempts}) : ${message}`);
      await db.from("agent_runs").update({ status: "error", error: message.slice(0, 500), finished_at: new Date().toISOString() }).eq("id", run.id);
      await db.rpc("fail_agent_task", { p_task: task.id, p_error: message, p_retry_in: "0 seconds" });
    }
  }

  async function drain() {
    for (let guard = 0; guard < 100; guard++) {
      const { data, error } = await db.rpc("claim_agent_task_in", { p_worker: worker, p_investigation: investigationId, p_lease: "2 minutes" });
      if (error) throw new Error(`File de tâches indisponible : ${error.message}`);
      const task = data?.[0];
      if (!task) return;
      await execute(task);
    }
  }

  const deadCount = async () => {
    const { count } = await db.from("agent_tasks").select("id", { count: "exact", head: true }).eq("investigation_id", investigationId).eq("status", "dead");
    return count ?? 0;
  };

  // Phase 1 : prise en charge, tri, spécialistes
  await openTask("leader", null, "leader", "coordinate", null);
  await drain();
  // Phase 2 : relais vers la relecture et l'explication
  await openTask("leader", null, "leader", "handoff", null);
  await drain();
  // Les règles décident même si le relecteur a échoué : le score ne dépend d'aucun agent
  state.risk = computeRisk(state.findings);
  // Phase 3 : clôture
  const dead = await deadCount();
  await openTask("leader", null, "leader", "close", null, { dead });
  await drain();
  const deadTasks = await deadCount();

  const explanation = state.explanation ?? explainWithTemplate(situation, state.findings, state.risk, state.callback);
  return {
    findings: state.findings,
    risk: state.risk,
    callback: state.callback,
    summary: explanation.summary,
    recommendation: explanation.recommendation,
    engine: explanation.engine,
    attackTypeId: state.attackTypeId,
    proposalIds: state.proposalIds,
    incomplete: deadTasks > 0,
    deadTasks,
  };
}
