import { describe, expect, it } from "vitest";
import { buildAgentSchema, isSuperAdminEmail, LOCKED_AGENTS, PIPELINE, schemaChecks, SIDE_AGENTS } from "@/core/admin/schema";

const agents = [
  { code: "leader", name: "Leader", is_enabled: true, can_propose: false, handles: ["mail.received"] },
  { code: "payment_guard", name: "Payment guard", is_enabled: true, can_propose: true, handles: ["payment.created"] },
  { code: "watcher", name: "Veilleur", is_enabled: false, can_propose: false, handles: null },
];
const tools = [
  { code: "check_iban", kind: "read", reads: ["bank_accounts", "payments"], writes: [] },
  { code: "write_step", kind: "write_trace", reads: [], writes: ["investigation_steps"] },
  { code: "propose_action", kind: "propose", reads: [], writes: ["agent_proposals"] },
  { code: "fetch_feed", kind: "network", reads: [], writes: ["threat_watch_items"] },
];
const grants = [
  { agent_code: "payment_guard", tool_code: "check_iban" },
  { agent_code: "payment_guard", tool_code: "write_step" },
  { agent_code: "payment_guard", tool_code: "propose_action" },
  { agent_code: "leader", tool_code: "write_step" },
  { agent_code: "watcher", tool_code: "fetch_feed" },
  { agent_code: "leader", tool_code: "outil_supprime" },
];
const prompts = [
  { agent_code: "leader", version: 1, is_current: false },
  { agent_code: "leader", version: 2, is_current: true },
  { agent_code: "payment_guard", version: 1, is_current: true },
];
const runs = [
  { agent_code: "payment_guard", status: "ok", input_tokens: 100, output_tokens: 20 },
  { agent_code: "payment_guard", status: "error", input_tokens: null, output_tokens: null },
  { agent_code: "payment_guard", status: "running", input_tokens: null, output_tokens: null },
];

describe("accès à l'administration", () => {
  it("liste vide : personne", () => expect(isSuperAdminEmail("a@b.fr", "")).toBe(false));
  it("adresse listée, casse et espaces ignorés ; les autres refusées", () => {
    expect(isSuperAdminEmail("Admin@Sentinelle.fr", " admin@sentinelle.fr , autre@x.fr")).toBe(true);
    expect(isSuperAdminEmail("admin@sentinelle.fr.evil.com", "admin@sentinelle.fr")).toBe(false);
    expect(isSuperAdminEmail(null, "admin@sentinelle.fr")).toBe(false);
  });
});

describe("schéma des agents", () => {
  const nodes = buildAgentSchema(agents, tools, grants, prompts, runs, { leader: "Chef d'orchestre" });
  const get = (c: string) => nodes.find((n) => n.code === c)!;
  it("outils rangés par nature, tables lues et écrites dédoublonnées", () => {
    const g = get("payment_guard");
    expect(g.tools).toEqual({ read: ["check_iban"], write_trace: ["write_step"], propose: ["propose_action"], network: [] });
    expect(g.reads).toEqual(["bank_accounts", "payments"]);
    expect(g.writes).toEqual(["agent_proposals", "investigation_steps"]);
  });
  it("consigne courante, nom français, autorisation vers un outil disparu ignorée", () => {
    expect(get("leader").promptVersion).toBe(2);
    expect(get("leader").name).toBe("Chef d'orchestre");
    expect(get("leader").tools.write_trace).toEqual(["write_step"]);
    expect(get("watcher").promptVersion).toBeNull();
  });
  it("passages, échecs et jetons sur la période", () => {
    expect(get("payment_guard")).toMatchObject({ runs: 3, failures: 1, tokens: 120 });
    expect(get("leader")).toMatchObject({ runs: 0, failures: 0, tokens: 0 });
  });
  it("garde-fous : verts sur un schéma sain", () => expect(schemaChecks(nodes).every((c) => c.ok)).toBe(true));
  it("garde-fous : un agent qui écrirait dans les paiements est signalé par son nom", () => {
    const bad = buildAgentSchema(agents, [...tools, { code: "pay", kind: "read", reads: [], writes: ["payments"] }], [...grants, { agent_code: "leader", tool_code: "pay" }], prompts, runs);
    const c = schemaChecks(bad)[0];
    expect(c.ok).toBe(false);
    expect(c.detail).toBe("Leader");
  });
  it("garde-fous : proposer sans y être autorisé, ou en service sans consigne", () => {
    const bad = buildAgentSchema([{ ...agents[0], code: "x", name: "X" }], tools, [{ agent_code: "x", tool_code: "propose_action" }], [], []);
    expect(schemaChecks(bad).map((c) => c.ok)).toEqual([true, false, false]);
  });
  it("parcours : chaque agent n'apparaît qu'une fois ; le chef d'orchestre est verrouillé", () => {
    const all = [...PIPELINE.flatMap((s) => s.agents), ...SIDE_AGENTS];
    expect(new Set(all).size).toBe(all.length);
    expect(LOCKED_AGENTS).toContain("leader");
  });
});
