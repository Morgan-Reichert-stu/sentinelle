import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { investigate } from "@/ai/agents/investigator";
import { createAiContext } from "@/ai/core/context";
import { createAiStore } from "@/ai/core/store";
import { processEvent } from "@/ai/orchestrator/orchestrator";
import { DISPLAY_ORDER } from "@/ai/pool/plan";
import { runAgentPool } from "@/ai/pool/runner";
import { buildRuleSet } from "@/ai/rules/engine";
import type { Situation } from "@/ai/types";
import { buildScenarioMail, type Scenario } from "@/core/demo/scenarios";
import { DEMO_ORG_SLUG } from "@/core/pool/live";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

/**
 * INTÉGRATION — pool d'agents sur la base LOCALE (pnpm db:start && pnpm seed).
 * Entreprise de démonstration Nova Services ; tout ce que le test crée est supprimé à la fin.
 */
const db = createAdminClient();
let org: { id: string; domains: string[] };
const createdEmails: string[] = [];
const createdInvestigations: string[] = [];
const createdEvents: string[] = [];

async function newMail(scenario: Scenario) {
  const { data: suppliers } = await db.from("counterparties").select("id, name, email_domains, contacts(full_name, email)").eq("organization_id", org.id).eq("kind", "supplier");
  const { data: rels } = await db.from("org_relationships").select("customer_counterparty_id").eq("customer_org_id", org.id);
  const networked = new Set((rels ?? []).map((r) => r.customer_counterparty_id));
  const usable = (suppliers ?? []).filter((s) => s.email_domains.length && s.contacts.length);
  const supplier = usable.find((s) => networked.has(s.id)) ?? usable[0];
  const { data: boss } = await db.from("organization_members").select("full_name").eq("organization_id", org.id).eq("role", "owner").limit(1).single();
  let seed = 0.42;
  const mail = buildScenarioMail({ scenario, supplier, boss, recipientFirstName: "Julien", orgEmailDomains: org.domains, random: () => (seed = (seed * 9301 + 0.49297) % 1) });
  const { data: email } = await db.from("emails").insert({ organization_id: org.id, to_addresses: ["julien.moreau@nova-services.fr"], ...mail, headers: mail.headers as NonNullable<Json> }).select("*").single();
  createdEmails.push(email!.id);
  const { data: event } = await db
    .from("events")
    .insert({ organization_id: org.id, type: "mail.received", source_module: "mail", entity_type: "email", entity_id: email!.id, payload: { emailId: email!.id } })
    .select("id")
    .single();
  createdEvents.push(event!.id);
  return { email: email!, eventId: event!.id };
}

async function investigationOf(eventId: string) {
  const { data } = await db.from("investigations").select("*").eq("event_id", eventId).single();
  createdInvestigations.push(data!.id);
  return data!;
}

const emailSituation = (email: Awaited<ReturnType<typeof newMail>>["email"]): Situation => ({
  kind: "email",
  entityType: "email",
  entityId: email.id,
  title: `Mail « ${email.subject.slice(0, 80)} »`,
  occurredAt: new Date(email.received_at),
  email,
  contacts: [],
  identifiers: { emails: [email.from_address], domains: [], phones: [], ibans: [] },
});

beforeAll(async () => {
  const { data: o } = await db.from("organizations").select("id, email_domains").eq("slug", DEMO_ORG_SLUG).maybeSingle();
  expect(o, "Base locale sans données de démo : lancez pnpm seed").toBeTruthy();
  org = { id: o!.id, domains: o!.email_domains };
});

afterAll(async () => {
  // Enquêtes : cascade sur étapes, alertes, tâches, exécutions, appels d'outils, propositions
  if (createdInvestigations.length) await db.from("investigations").delete().in("id", createdInvestigations);
  if (createdEvents.length) await db.from("events").delete().in("id", createdEvents);
  if (createdEmails.length) await db.from("emails").delete().in("id", createdEmails);
});

describe("pool d'agents : analyse complète d'un mail (bout en bout, via l'orchestrateur)", () => {
  const cases: { scenario: Scenario; alert: boolean; attack: string | null }[] = [
    { scenario: "fake_rib", alert: true, attack: "ATK-01" },
    { scenario: "ceo_fraud", alert: true, attack: "ATK-02" },
    { scenario: "phishing", alert: true, attack: "ATK-15" },
    { scenario: "prompt_injection", alert: true, attack: "ATK-14" },
    { scenario: "voice_clone", alert: true, attack: "ATK-12" },
    { scenario: "fake_factoring", alert: true, attack: "ATK-03" },
    { scenario: "legit", alert: false, attack: null },
  ];

  for (const c of cases) {
    it(`${c.scenario} : ${c.alert ? "alerte + propositions à valider" : "aucune alerte"}`, async () => {
      const moneyBefore = await db.from("bank_accounts").select("id", { count: "exact", head: true }).eq("organization_id", org.id);
      const paymentsBefore = await db.from("payments").select("id, status").eq("organization_id", org.id);

      const { email, eventId } = await newMail(c.scenario);
      await processEvent(eventId);

      const inv = await investigationOf(eventId);
      expect(inv.status).toBe("completed");
      expect(inv.attack_type_id).toBe(c.attack);

      // La file : 3 tâches du chef d'orchestre, le tri, 3 spécialistes, le relecteur, l'assistant — toutes terminées
      const { data: tasks } = await db.from("agent_tasks").select("agent_code, kind, status, attempts").eq("investigation_id", inv.id);
      expect(tasks!.map((t) => `${t.agent_code}:${t.kind}`).sort()).toEqual(
        ["assistant:explain", "email_analyst:analyse", "identity_verifier:analyse", "leader:close", "leader:coordinate", "leader:handoff", "payment_guard:analyse", "reviewer:review", "triage:sort"].sort(),
      );
      expect(tasks!.every((t) => t.status === "done" && t.attempts === 1)).toBe(true);

      // Chaque tâche = une exécution réussie ; aucun appel d'outil refusé
      const { data: runs } = await db.from("agent_runs").select("id, agent_code, status, model").eq("organization_id", org.id).in("task_id", (await db.from("agent_tasks").select("id").eq("investigation_id", inv.id)).data!.map((t) => t.id));
      expect(runs).toHaveLength(9);
      expect(runs!.every((r) => r.status === "ok")).toBe(true);
      expect(runs![0].model).toBe("règles (hors ligne)");
      const { data: calls } = await db.from("agent_tool_calls").select("tool_code, status").in("run_id", runs!.map((r) => r.id));
      expect(calls!.length).toBeGreaterThan(9);
      expect(calls!.filter((x) => x.status !== "ok")).toEqual([]);
      // Le chef d'orchestre consulte le contexte de l'entreprise à chaque analyse
      expect(calls!.map((x) => x.tool_code)).toContain("search_client_context");

      // La trace visible reste investigation_steps, chaque étape rattachée à l'exécution qui l'a écrite
      const { data: steps } = await db.from("investigation_steps").select("agent, agent_run_id, tool").eq("investigation_id", inv.id);
      expect(steps!.length).toBeGreaterThan(5);
      expect(steps!.every((s) => s.agent_run_id && (DISPLAY_ORDER as string[]).includes(s.agent))).toBe(true);
      const agentsSeen = new Set(steps!.map((s) => s.agent));
      for (const a of ["leader", "triage", "email_analyst", "identity_verifier", "payment_guard", "reviewer"]) expect(agentsSeen, a).toContain(a);

      // Les règles décident : même score que l'enquêteur classique sur la même situation
      const ai = createAiContext(org.id);
      const classic = await investigate({ ai, rules: buildRuleSet(await ai.ruleOverrides()), situation: emailSituation(email) }, async () => {});
      expect(inv.risk_score).toBe(classic.risk.score);

      const { data: alert } = await db.from("alerts").select("id, level, attack_type_id").eq("investigation_id", inv.id).maybeSingle();
      const { data: proposals } = await db.from("agent_proposals").select("action, status, alert_id").eq("investigation_id", inv.id);
      if (c.alert) {
        expect(alert).toBeTruthy();
        expect(alert!.attack_type_id).toBe(c.attack);
        expect(proposals!.length).toBeGreaterThan(0);
        // Propositions en attente d'une personne, rattachées à l'alerte
        expect(proposals!.every((p) => p.status === "proposed" && p.alert_id === alert!.id)).toBe(true);
      } else {
        expect(alert).toBeNull();
        expect(proposals).toEqual([]);
      }

      // Aucun agent ne touche à l'argent ni aux données de référence
      const moneyAfter = await db.from("bank_accounts").select("id", { count: "exact", head: true }).eq("organization_id", org.id);
      const paymentsAfter = await db.from("payments").select("id, status").eq("organization_id", org.id);
      expect(moneyAfter.count).toBe(moneyBefore.count);
      expect(paymentsAfter.data).toEqual(paymentsBefore.data);
    });
  }
});

describe("pool d'agents : garde-fous", () => {
  async function poolOn(scenario: Scenario, options: Parameters<typeof runAgentPool>[0]["options"]) {
    const { email, eventId } = await newMail(scenario);
    const store = createAiStore(org.id);
    const investigationId = await store.startInvestigation({ eventId, entityType: "email", entityId: email.id, model: "test" });
    createdInvestigations.push(investigationId);
    const ai = createAiContext(org.id);
    const result = await runAgentPool({
      organizationId: org.id,
      eventId,
      investigationId,
      ai,
      rules: buildRuleSet(await ai.ruleOverrides()),
      situation: emailSituation(email),
      model: "test",
      writeStep: (agent, runId, f) => store.addStep(investigationId, agent, f, runId),
      options,
    });
    return { result, investigationId };
  }

  it("échec = fermé : un spécialiste en panne épuise ses 3 essais, sa tâche est « dead », l'analyse est incomplète", async () => {
    const { result, investigationId } = await poolOn("fake_rib", { failAgents: ["payment_guard"] });
    expect(result.incomplete).toBe(true);
    expect(result.deadTasks).toBe(1);
    const { data: task } = await db.from("agent_tasks").select("status, attempts, last_error, finished_at").eq("investigation_id", investigationId).eq("agent_code", "payment_guard").single();
    expect(task).toMatchObject({ status: "dead", attempts: 3 });
    expect(task!.finished_at).not.toBeNull();
    // Les autres agents ont travaillé, et le score des règles existe malgré tout
    expect(result.findings.length).toBeGreaterThan(0);
    expect(result.risk.score).toBeGreaterThan(0);
    // Le chef d'orchestre l'annonce dans la trace visible
    const { data: last } = await db.from("investigation_steps").select("agent, label, outcome").eq("investigation_id", investigationId).order("id", { ascending: false }).limit(1).single();
    expect(last).toMatchObject({ agent: "leader", outcome: "warn" });
    expect(last!.label).toContain("analyse incomplète");
  });

  it("échec = fermé : chef d'orchestre en panne → aucune analyse, mais analyse déclarée incomplète", async () => {
    const { result } = await poolOn("legit", { failAgents: ["leader"] });
    expect(result.incomplete).toBe(true);
    expect(result.deadTasks).toBe(3);
    expect(result.findings).toEqual([]);
  });

  it("un outil non autorisé est refusé et tracé", async () => {
    await db.from("agent_tool_grants").delete().eq("agent_code", "payment_guard").eq("tool_code", "check_iban");
    try {
      const { investigationId } = await poolOn("fake_rib", {});
      const { data: tasks } = await db.from("agent_tasks").select("id").eq("investigation_id", investigationId);
      const { data: runs } = await db.from("agent_runs").select("id").in("task_id", tasks!.map((t) => t.id)).eq("agent_code", "payment_guard");
      const { data: denied } = await db.from("agent_tool_calls").select("tool_code, status").in("run_id", runs!.map((r) => r.id)).eq("status", "denied");
      expect(denied).toEqual([{ tool_code: "check_iban", status: "denied" }]);
      const { data: steps } = await db.from("investigation_steps").select("label").eq("investigation_id", investigationId).eq("agent", "payment_guard");
      expect(steps!.some((s) => s.label.includes("non autorisé"))).toBe(true);
    } finally {
      await db.from("agent_tool_grants").insert({ agent_code: "payment_guard", tool_code: "check_iban" });
    }
  });

  it("la file reste idempotente : rejouer l'ouverture d'une tâche ne la duplique pas", async () => {
    const { investigationId } = await poolOn("legit", {});
    const { data: before } = await db.from("agent_tasks").select("id").eq("investigation_id", investigationId);
    const { error } = await db.from("agent_tasks").insert({ organization_id: org.id, agent_code: "triage", kind: "sort", investigation_id: investigationId, idempotency_key: `${investigationId}:triage:sort` });
    expect(error?.code).toBe("23505");
    const { data: after } = await db.from("agent_tasks").select("id").eq("investigation_id", investigationId);
    expect(after).toHaveLength(before!.length);
  });
});
