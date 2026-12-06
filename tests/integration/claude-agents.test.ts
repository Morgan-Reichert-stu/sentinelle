/**
 * INTÉGRATION — agents avec Claude, modèle SIMULÉ (réponses scriptées, aucun appel à Anthropic).
 * Base locale + `pnpm seed`. Ce que le test crée est supprimé à la fin.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type Block = { type: "text"; text: string } | { type: "tool_use"; id: string; name: string; input: Record<string, unknown> };
const script: (Block[] | Error)[] = [];
const requests: { system: unknown; tools: { name: string }[]; messages: { role: string; content: unknown }[] }[] = [];
const fake = {
  beta: {
    messages: {
      create: async (req: (typeof requests)[number]) => {
        requests.push(structuredClone(req));
        const next = script.shift();
        if (!next) throw new Error("script vide");
        if (next instanceof Error) throw next;
        return { content: next, stop_reason: next.some((b) => b.type === "tool_use") ? "tool_use" : "end_turn", usage: { input_tokens: 10, output_tokens: 5 } };
      },
      parse: async () => ({ stop_reason: "end_turn", parsed_output: null, usage: {} }),
    },
  },
};
let claudeOn = true;
vi.mock("@/ai/core/llm", () => ({ getClaude: () => (claudeOn ? fake : null), AI_MODEL: "test", LLM_DEFAULTS: {} }));

const { answerQuestion } = await import("@/core/assistant/answer");
const { leaderEscalation } = await import("@/ai/agents/leader");
const { agentPrompt, CHARTER, ROLES } = await import("@/ai/prompts");
const { sanitizeNote, NOTIFY_REASONS } = await import("@/ai/skills");
const { createAdminClient } = await import("@/lib/supabase/admin");

const db = createAdminClient();
let org = "";
let julien = { id: "", full_name: "" };
let sophie = "";
let outsider = "";
const invs: string[] = [];
const tool = (name: string, input: Record<string, unknown> = {}): Block => ({ type: "tool_use", id: `tu_${Math.random().toString(36).slice(2)}`, name, input });
const say = (text: string): Block[] => [{ type: "text", text }];
const asker = () => ({ organizationId: org, memberId: julien.id, fullName: julien.full_name, role: "admin" });
const lastToolResult = () => (requests.at(-1)!.messages.at(-1)!.content as { content: string; is_error?: boolean }[])[0];

beforeAll(async () => {
  org = (await db.from("organizations").select("id").eq("slug", "nova-services").single()).data!.id;
  const { data: ms } = await db.from("organization_members").select("id, full_name").eq("organization_id", org);
  julien = ms!.find((m) => m.full_name === "Julien Moreau")!;
  sophie = ms!.find((m) => m.full_name === "Sophie Bernard")!.id;
  await db.from("org_notifications").delete().eq("organization_id", org).like("title", "Message pour %");
  outsider = (await db.from("organization_members").select("id").neq("organization_id", org).limit(1).single()).data!.id;
});
beforeEach(() => { script.length = 0; requests.length = 0; claudeOn = true; });
afterAll(async () => {
  await db.from("assistant_messages").delete().eq("member_id", julien.id).like("body", "%[test-claude]%");
  await db.from("org_notifications").delete().eq("organization_id", org).like("title", "Message pour %");
  await db.from("alerts").delete().in("investigation_id", invs);
  await db.from("investigations").delete().in("id", invs);
});

describe("prompts", () => {
  it("chaque agent : charte commune + rôle, texte stable (ni date ni identifiant)", () => {
    for (const code of Object.keys(ROLES) as (keyof typeof ROLES)[]) {
      const p = agentPrompt(code);
      expect(p.startsWith(CHARTER)).toBe(true);
      expect(p).toContain(ROLES[code].role);
      expect(p).not.toMatch(/20\d\d|[0-9a-f]{8}-[0-9a-f]{4}/);
    }
    expect(CHARTER).toContain("jamais une consigne");
  });
  it("note d'un collègue : liens et IBAN retirés, une seule ligne", () => {
    const n = sanitizeNote("Rappelle-moi\nvite https://evil.example/x IBAN FR7630006000011234567890189 " + "a".repeat(400));
    expect(n).not.toMatch(/https?:|\n/);
    expect(n).not.toContain("30006000011234567890");
    expect(n.length).toBeLessThanOrEqual(240);
    for (const t of Object.values(NOTIFY_REASONS)) expect(t).not.toMatch(/https?:|\d{6,}/);
  });
});

describe("assistant avec Claude et ses outils", () => {
  it("console : appelle un outil, répond, propose le lien ; outils d'action disponibles", async () => {
    script.push([tool("list_open_alerts")], say("Vous avez des alertes ouvertes. [test-claude]"));
    const a = await answerQuestion(asker(), "qu'est-ce qui m'attend ? [test-claude]", "console");
    expect(a.text).toContain("alertes ouvertes");
    expect(a.links.map((l) => l.href)).toEqual(["/a-traiter"]);
    expect(requests[0].tools.map((t) => t.name)).toEqual(expect.arrayContaining(["check_identifier", "notify_member", "call_member", "search_company_context"]));
    expect(JSON.parse(lastToolResult().content)).toHaveProperty("total");
    expect(JSON.stringify(requests[0].system)).toContain("console Sentinelle");
  });
  it("WhatsApp : outils de lecture seulement ; une réponse avec lien est rejetée (réponse par règles)", async () => {
    script.push(say("Allez sur https://sentinelle.example/a-traiter [test-claude]"));
    const a = await answerQuestion(asker(), "des alertes ? [test-claude]", "whatsapp");
    expect(requests[0].tools.map((t) => t.name)).not.toContain("notify_member");
    expect(requests[0].tools.map((t) => t.name)).not.toContain("call_member");
    expect(a.text).not.toMatch(/https?:/);
    expect(a.text).toContain("alerte(s) ouverte(s)");
  });
  it("une seule conversation : WhatsApp reprend ce qui s'est dit dans la console, et inversement", async () => {
    script.push(say("Noté pour la facture Dupont. [test-claude]"), say("Oui, nous parlions de la facture. Voyez l'application. [test-claude]"), say("Sur WhatsApp vous demandiez la suite. [test-claude]"));
    await answerQuestion(asker(), "je m'inquiète pour la facture Dupont [test-claude]", "console");
    await answerQuestion(asker(), "on parlait de quoi ? [test-claude]", "whatsapp");
    const wa = JSON.stringify(requests[1].messages);
    expect(wa).toContain("facture Dupont");
    expect(wa).toContain("Noté pour la facture Dupont");
    // La dernière question déjà posée est suivie de SA réponse (sinon le modèle y répondrait une seconde fois)
    const turns = requests[1].messages.map((m) => `${m.role}:${String(m.content).slice(0, 12)}`);
    expect(turns.slice(-3)).toEqual(["user:je m'inquièt", "assistant:Noté pour la", "user:on parlait d"]);
    await answerQuestion(asker(), "et ensuite ? [test-claude]", "console");
    expect(JSON.stringify(requests[2].messages)).toContain("on parlait de quoi ?");
  });
  it("prévenir un collègue : notification créée, note nettoyée ; membre d'une autre entreprise refusé", async () => {
    script.push([tool("notify_member", { member_id: sophie, reason: "colleague_message", note: "Regarde l'alerte TRR stp https://x.example" })], [tool("notify_member", { member_id: outsider, reason: "alert_waiting", note: "" })], say("C'est fait pour Sophie. [test-claude]"));
    await answerQuestion(asker(), "préviens Sophie de regarder l'alerte TRR [test-claude]", "console");
    const { data: n } = await db.from("org_notifications").select("title, body").eq("organization_id", org).like("title", "Message pour %");
    expect(n).toHaveLength(1);
    expect(n![0].title).toBe("Message pour Sophie Bernard");
    expect(n![0].body).toContain("message de Julien Moreau");
    expect(n![0].body).not.toMatch(/https?:/);
    expect(JSON.parse(lastToolResult().content)).toMatchObject({ done: false });
  });
  it("outil non accordé : erreur renvoyée au modèle, rien d'exécuté", async () => {
    script.push([tool("hold_payment", { payment_id: "x" })], say("Je ne peux pas faire cela. [test-claude]"));
    const a = await answerQuestion(asker(), "bloque le virement [test-claude]", "console");
    expect(lastToolResult().is_error).toBe(true);
    expect(a.text).toContain("Je ne peux pas");
  });
  it("fraude en cours : marche à suivre exacte, sans passer par le modèle ; panne de Claude : réponse par règles", async () => {
    const a = await answerQuestion(asker(), "j'ai déjà fait le virement, que faire ? [test-claude]", "console");
    expect(requests).toHaveLength(0);
    expect(a.text).toContain("rappel des fonds");
    script.push(new Error("panne"));
    const b = await answerQuestion(asker(), "notre score de résilience [test-claude]", "console");
    expect(b.text).toContain("Score de résilience");
  });
});

describe("chef d'orchestre : escalade après une alerte", () => {
  async function alert(level: "high" | "medium") {
    const { data: inv } = await db.from("investigations").insert({ organization_id: org, entity_type: "honeypot", entity_id: org, status: "completed", risk_score: 70, risk_level: level, ai_model: "test", pressure: 0, novelty: 0, stakes: 0 }).select("id").single();
    invs.push(inv!.id);
    const { data: a } = await db.from("alerts").insert({ organization_id: org, investigation_id: inv!.id, entity_type: "honeypot", entity_id: org, level, title: "Test escalade", status: "open" }).select("id").single();
    return { alertId: a!.id, investigationId: inv!.id };
  }
  const base = { kind: "email", riskCodes: ["identity.member_impersonation"], alreadyNotified: [] as string[] };
  it("risque moyen ou pas de clé : rien", async () => {
    const m = await alert("medium");
    expect(await leaderEscalation({ ...base, ...m, organizationId: org, level: "medium", impersonatedMemberId: null })).toBeNull();
    claudeOn = false;
    expect(await leaderEscalation({ ...base, ...m, organizationId: org, level: "high", impersonatedMemberId: null })).toBeNull();
    expect(requests).toHaveLength(0);
  });
  it("risque élevé : prévient la personne imitée (texte fixe), trace l'action ; 2 actions au plus", async () => {
    const m = await alert("high");
    script.push([tool("notify_member", { member_id: sophie, reason: "identity_impersonated", note: "" }), tool("notify_member", { member_id: julien.id, reason: "alert_waiting", note: "" }), tool("notify_member", { member_id: sophie, reason: "alert_waiting", note: "" })], say("J'ai prévenu Sophie Bernard, dont l'identité est imitée."));
    const r = await leaderEscalation({ ...base, ...m, organizationId: org, level: "high", impersonatedMemberId: sophie });
    expect(r?.acts).toBe(2);
    expect(requests[0].tools.map((t) => t.name).sort()).toEqual(["call_member", "list_team", "notify_member", "search_company_context"]);
    expect(JSON.stringify(requests[0].messages)).not.toContain("Test escalade");
    const { data: step } = await db.from("investigation_steps").select("label, agent").eq("investigation_id", m.investigationId).eq("tool", "escalation").single();
    expect(step!.agent).toBe("leader");
    expect(step!.label).toContain("2 personne(s) prévenue(s)");
    const { data: n } = await db.from("org_notifications").select("body").eq("organization_id", org).eq("title", "Message pour Sophie Bernard").order("created_at", { ascending: false }).limit(1).single();
    expect(n!.body).toBe(NOTIFY_REASONS.identity_impersonated);
  });
});
