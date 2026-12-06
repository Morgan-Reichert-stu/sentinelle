/**
 * ACTIVITÉ DES AGENTS (console du client) — mise en forme pure, testable.
 * Un seul fil, du plus récent au plus ancien : notifications, propositions, constats, exécutions.
 */
export type ActivityKind = "notification" | "proposal" | "finding" | "execution";
export type Tone = "ok" | "warn" | "bad" | "info";
export type ActivityItem = { id: string; at: string; kind: ActivityKind; agent: string | null; title: string; detail: string | null; tone: Tone; link: string | null };

export const AGENT_NAMES: Record<string, string> = {
  leader: "Chef d'orchestre", triage: "Tri", email_analyst: "Analyste mail", identity_verifier: "Vérificateur d'identité",
  payment_guard: "Gardien des paiements", reviewer: "Relecteur", assistant: "Assistant", watcher: "Veilleur", investigator: "Enquêteur",
};
export const AGENT_COLORS: Record<string, string> = {
  leader: "#16a34a", triage: "#0d9488", email_analyst: "#0891b2", identity_verifier: "#65a30d", payment_guard: "#059669", reviewer: "#ca8a04", assistant: "#2563eb", watcher: "#d97706", investigator: "#64748b",
};

const IBAN = /\b([A-Z]{2}\d{2})(?:\s?[A-Z0-9]{4}){2,7}\s?([A-Z0-9]{1,4})\b/g;
/** Fenêtre flottante, souvent partagée à l'écran : les IBAN y sont masqués. */
export const mask = (t: string | null | undefined) => (t ? t.replace(IBAN, (m, a: string) => `${a} •••• ${m.replace(/\s/g, "").slice(-4)}`) : null);

/** Une ligne de fil : sans balisage, sans retour à la ligne, coupée proprement. */
export const brief = (t: string, max = 180) => {
  const flat = t.replace(/[*_`#]+/g, "").replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max).replace(/\s+\S*$/, "")}…` : flat;
};

type Meta = Record<string, unknown> | null;
/** Journal d'audit → notification lisible. null = action sans intérêt pour ce fil. */
export function describeAudit(action: string, meta: Meta): Pick<ActivityItem, "agent" | "title" | "detail" | "tone"> | null {
  const agent = typeof meta?.agent === "string" ? meta.agent : null;
  switch (action) {
    case "agent.notify_member":
      return { agent: agent ?? "assistant", title: "A prévenu un membre de l'équipe", detail: meta?.phone ? "Notification dans Sentinelle et message sur son téléphone." : "Notification dans Sentinelle.", tone: "info" };
    case "agent.call_member":
      return { agent: agent ?? "leader", title: "A fait appeler un membre de l'équipe", detail: "Appel vocal au sujet d'une alerte ouverte.", tone: "warn" };
    case "alert.out_of_band_sent":
      return { agent: "leader", title: "Alerte envoyée sur le téléphone", detail: `${Number(meta?.sent ?? 0)} message(s) envoyé(s), sans lien ni donnée sensible.`, tone: "warn" };
    case "alert.call_placed":
      return { agent: "leader", title: "Appel d'alerte critique lancé", detail: "La personne doit confirmer en appuyant sur 1.", tone: "bad" };
    case "alert.call_escalated":
      return { agent: "leader", title: "Sans réponse : le responsable est appelé", detail: null, tone: "bad" };
    case "alert.call_acknowledged":
      return { agent: "leader", title: "Appel d'alerte confirmé par la personne", detail: null, tone: "ok" };
    case "assistant.message":
      return { agent: "assistant", title: `A répondu ${meta?.via === "sms" ? "par SMS" : "sur WhatsApp"}`, detail: null, tone: "info" };
    default:
      return null;
  }
}

const LEVELS: Record<string, string> = { low: "à vérifier", medium: "à vérifier", high: "risque élevé", critical: "risque critique" };
export const alertItem = (a: { id: string; title: string; level: string; created_at: string }): ActivityItem => ({
  id: `alert-${a.id}`, at: a.created_at, kind: "notification", agent: "leader", title: `Alerte ouverte · ${LEVELS[a.level] ?? a.level}`, detail: mask(a.title), tone: a.level === "critical" || a.level === "high" ? "bad" : "warn", link: `/a-traiter?alert=${a.id}`,
});

const OUTCOME: Record<string, Tone> = { pass: "ok", info: "info", warn: "warn", fail: "bad" };
export const stepItem = (s: { id: number | string; agent: string; tool: string | null; label: string; outcome: string; created_at: string }): ActivityItem => ({
  id: `step-${s.id}`, at: s.created_at, kind: "finding", agent: s.agent, title: brief(mask(s.label) ?? ""), detail: s.tool && s.tool !== s.agent ? `outil ${s.tool}` : null, tone: OUTCOME[s.outcome] ?? "info", link: null,
});

export const toolItem = (c: { id: string; tool_code: string; status: string; result_summary: string | null; duration_ms: number | null; called_at: string }, agent: string | null): ActivityItem => ({
  id: `tool-${c.id}`, at: c.called_at, kind: "execution", agent, title: c.status === "denied" ? `Outil refusé : ${c.tool_code}` : c.tool_code,
  detail: [mask(c.result_summary), c.duration_ms != null ? `${c.duration_ms} ms` : null].filter(Boolean).join(" · ") || null, tone: c.status === "ok" ? "info" : "bad", link: null,
});

const PROPOSAL_STATUS: Record<string, { text: string; tone: Tone }> = {
  proposed: { text: "attend votre décision", tone: "warn" }, approved: { text: "acceptée", tone: "ok" }, rejected: { text: "refusée", tone: "info" }, expired: { text: "expirée", tone: "info" }, executed: { text: "faite", tone: "ok" },
};
export const proposalItem = (p: { id: string; action: string; reason: string | null; status: string; created_at: string }, label: string, agent: string | null): ActivityItem => ({
  id: `prop-${p.id}`, at: p.created_at, kind: "proposal", agent, title: `Proposition : ${label} · ${PROPOSAL_STATUS[p.status]?.text ?? p.status}`, detail: mask(p.reason), tone: PROPOSAL_STATUS[p.status]?.tone ?? "info", link: "/a-traiter",
});

/** Fil unique : plus récent d'abord, sans doublon, borné. */
export function mergeActivity(lists: ActivityItem[][], limit = 120): ActivityItem[] {
  const seen = new Set<string>();
  return lists.flat().filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}
