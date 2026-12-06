/**
 * ADMINISTRATION — schéma des agents (logique pure, testable) : qui passe après qui,
 * et ce que chaque agent a le droit de lire, d'écrire ou de proposer d'après la base.
 */
export type ToolKind = "read" | "write_trace" | "propose" | "network";
export type AgentRow = { code: string; name: string; is_enabled: boolean; can_propose: boolean; handles: string[] | null };
export type ToolRow = { code: string; kind: string; reads: string[] | null; writes: string[] | null };
export type GrantRow = { agent_code: string; tool_code: string };
export type PromptRow = { agent_code: string; version: number; is_current: boolean };
export type RunRow = { agent_code: string; status: string; input_tokens: number | null; output_tokens: number | null };

export type AgentNode = {
  code: string;
  name: string;
  enabled: boolean;
  canPropose: boolean;
  handles: string[];
  promptVersion: number | null;
  tools: Record<ToolKind, string[]>;
  reads: string[];
  writes: string[];
  runs: number;
  failures: number;
  tokens: number;
};

/** Agents que l'on ne peut pas arrêter depuis l'écran : sans eux aucune analyse ne démarre. */
export const LOCKED_AGENTS = ["leader"];

/** Étapes de l'analyse d'un événement, dans l'ordre. Les autres agents travaillent à côté. */
export const PIPELINE: { title: string; agents: string[] }[] = [
  { title: "Prend en charge", agents: ["leader"] },
  { title: "Qualifie", agents: ["triage"] },
  { title: "Enquêtent", agents: ["email_analyst", "identity_verifier", "payment_guard"] },
  { title: "Relit", agents: ["reviewer"] },
];
export const SIDE_AGENTS = ["assistant", "watcher"];

/** Un passage en cours n'est pas un échec : seuls « error » et « refused » comptent. */
export const isFailure = (status: string) => status === "error" || status === "refused";

const KINDS: ToolKind[] = ["read", "write_trace", "propose", "network"];

export function buildAgentSchema(agents: AgentRow[], tools: ToolRow[], grants: GrantRow[], prompts: PromptRow[], runs: RunRow[], labels: Record<string, string> = {}): AgentNode[] {
  const toolByCode = new Map(tools.map((t) => [t.code, t]));
  return agents.map((a) => {
    const granted = grants.filter((g) => g.agent_code === a.code).map((g) => toolByCode.get(g.tool_code)).filter((t): t is ToolRow => !!t);
    const byKind = Object.fromEntries(KINDS.map((k) => [k, granted.filter((t) => t.kind === k).map((t) => t.code).sort()])) as Record<ToolKind, string[]>;
    const uniq = (xs: string[]) => [...new Set(xs)].sort();
    const mine = runs.filter((r) => r.agent_code === a.code);
    return {
      code: a.code,
      name: labels[a.code] ?? a.name,
      enabled: a.is_enabled,
      canPropose: a.can_propose,
      handles: a.handles ?? [],
      promptVersion: prompts.find((p) => p.agent_code === a.code && p.is_current)?.version ?? null,
      tools: byKind,
      reads: uniq(granted.flatMap((t) => t.reads ?? [])),
      writes: uniq(granted.flatMap((t) => t.writes ?? [])),
      runs: mine.length,
      failures: mine.filter((r) => isFailure(r.status)).length,
      tokens: mine.reduce((n, r) => n + (r.input_tokens ?? 0) + (r.output_tokens ?? 0), 0),
    };
  });
}

/** Garde-fous du schéma, affichés en clair : chacun doit rester vrai. */
export function schemaChecks(nodes: AgentNode[]) {
  const MONEY = ["payments", "bank_accounts", "counterparties", "contacts"];
  const touching = nodes.filter((n) => n.writes.some((w) => MONEY.includes(w))).map((n) => n.name);
  const proposers = nodes.filter((n) => n.tools.propose.length > 0 && !n.canPropose).map((n) => n.name);
  return [
    { label: "Aucun agent n'écrit dans les paiements, les IBAN, les tiers ou les contacts", ok: touching.length === 0, detail: touching.join(", ") },
    { label: "Seuls les agents autorisés peuvent proposer une action", ok: proposers.length === 0, detail: proposers.join(", ") },
    { label: "Chaque agent en service a une consigne versionnée", ok: nodes.filter((n) => n.enabled && n.code !== "watcher").every((n) => n.promptVersion !== null), detail: nodes.filter((n) => n.enabled && n.code !== "watcher" && n.promptVersion === null).map((n) => n.name).join(", ") },
  ];
}

/** Adresses autorisées (SUPER_ADMIN_EMAILS, séparées par des virgules). Liste vide = personne. */
export function isSuperAdminEmail(email: string | null | undefined, list: string) {
  const allowed = list.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return !!email && allowed.includes(email.trim().toLowerCase());
}
