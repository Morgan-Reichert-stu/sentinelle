import "server-only";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AI_MODEL, getClaude, LLM_DEFAULTS } from "@/ai/core/llm";
import { agentPrompt } from "@/ai/prompts";
import { DEFAULT_RULES } from "@/ai/rules/defaults";
import { buildRuleSet } from "@/ai/rules/engine";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * ENTRAÎNEMENT DE L'AGENT — À LA DEMANDE (bouton dans Règles ou `pnpm agent:train`), jamais en continu.
 *
 * 1. Les DONNÉES : les décisions de l'entreprise sur 180 jours.
 *    - exemples positifs : alertes confirmées « fraude » ;
 *    - exemples négatifs : alertes jugées « légitimes » ou écartées, et analyses restées sous le seuil ;
 *    - les alertes encore ouvertes ne comptent pas (pas de décision).
 * 2. Les STATISTIQUES (déterministes, reproductibles) : pour chaque règle, combien de fois elle s'est
 *    déclenchée sur une fraude et sur un cas légitime ; pour le seuil, combien de fraudes il attrape
 *    et combien de fausses alertes il produit.
 * 3. Les PROPOSITIONS (calculées, pas inventées) : monter le poids d'une règle fiable, baisser celui d'une
 *    règle qui crie au loup, ajuster le seuil sans jamais laisser passer une fraude connue.
 * 4. L'AGENT (Claude, si une clé est configurée) ne voit que ces compteurs : il explique chaque
 *    proposition en mots simples et peut suggérer des idées de règles. Il ne change aucun chiffre.
 * Rien n'est appliqué : une personne habilitée accepte ou refuse chaque proposition.
 */
type Sample = { investigationId: string; score: number; label: "fraud" | "legit"; rules: string[] };
export type Proposal = { key: string; kind: "weight" | "threshold" | "disable" | "idea"; rule_code: string | null; current_value: number | null; suggested_value: number | null; title: string; rationale: string; evidence: Record<string, number | string> };

const MIN_FIRES = 2;

export async function trainAgent(organizationId: string, startedBy: string | null) {
  const db = createAdminClient();
  const since = new Date(Date.now() - 180 * 86_400_000).toISOString();
  const [{ data: org }, { data: invs }, { data: alerts }, { data: overrides }] = await Promise.all([
    db.from("organizations").select("alert_threshold").eq("id", organizationId).single(),
    db.from("investigations").select("id, risk_score").eq("organization_id", organizationId).eq("status", "completed").gte("started_at", since).limit(2000),
    db.from("alerts").select("investigation_id, status").eq("organization_id", organizationId).gte("created_at", since),
    db.from("rules").select("code, is_enabled, weight, params").eq("organization_id", organizationId),
  ]);
  const threshold = org?.alert_threshold ?? 40;
  const rules = buildRuleSet(overrides ?? []);
  const alertBy = new Map((alerts ?? []).map((a) => [a.investigation_id, a.status]));

  // Règles déclenchées par analyse (le code de la règle est conservé dans detail.rule)
  const ids = (invs ?? []).map((i) => i.id);
  const fired = new Map<string, Set<string>>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data: steps } = await db.from("investigation_steps").select("investigation_id, detail").in("investigation_id", ids.slice(i, i + 200)).gt("weight", 0);
    for (const s of steps ?? []) {
      const code = (s.detail as { rule?: string } | null)?.rule;
      if (!code) continue;
      if (!fired.has(s.investigation_id)) fired.set(s.investigation_id, new Set());
      fired.get(s.investigation_id)!.add(code);
    }
  }

  const samples: Sample[] = [];
  for (const inv of invs ?? []) {
    const st = alertBy.get(inv.id);
    const label = st === "fraud" ? "fraud" : st === "legit" || st === "dismissed" || (!st && (inv.risk_score ?? 0) < threshold) ? "legit" : null;
    if (!label) continue; // alerte ouverte : pas encore de décision
    samples.push({ investigationId: inv.id, score: inv.risk_score ?? 0, label, rules: [...(fired.get(inv.id) ?? [])] });
  }
  const P = samples.filter((s) => s.label === "fraud").length;
  const N = samples.length - P;

  // --- Le réglage actuel, mesuré ---
  const tp = samples.filter((s) => s.label === "fraud" && s.score >= threshold).length;
  const fp = samples.filter((s) => s.label === "legit" && s.score >= threshold).length;
  const perRule: Record<string, { fraud: number; legit: number; weight: number; enabled: boolean }> = {};
  for (const r of rules.all()) perRule[r.code] = { fraud: 0, legit: 0, weight: r.weight, enabled: r.enabled };
  for (const s of samples) for (const code of s.rules) if (perRule[code]) perRule[code][s.label] += 1;

  // --- Propositions calculées ---
  const proposals: Proposal[] = [];
  for (const [code, r] of Object.entries(perRule)) {
    const def = DEFAULT_RULES.find((d) => d.code === code);
    if (!def || !r.enabled) continue;
    const total = r.fraud + r.legit;
    const precision = total ? r.fraud / total : 0;
    if (r.fraud >= MIN_FIRES && precision >= 0.8 && r.weight < 50) {
      proposals.push({ key: `w:${code}`, kind: "weight", rule_code: code, current_value: r.weight, suggested_value: Math.min(60, r.weight + 10), title: `Renforcer « ${def.name} »`, rationale: "", evidence: { fraudes: r.fraud, legitimes: r.legit, precision: Math.round(precision * 100) } });
    } else if (r.legit >= 4 && r.fraud === 0) {
      proposals.push({ key: `d:${code}`, kind: "disable", rule_code: code, current_value: r.weight, suggested_value: 0, title: `Mettre en pause « ${def.name} »`, rationale: "", evidence: { fraudes: 0, legitimes: r.legit } });
    } else if (r.legit >= MIN_FIRES && precision <= 0.34 && r.weight > 10) {
      proposals.push({ key: `w:${code}`, kind: "weight", rule_code: code, current_value: r.weight, suggested_value: Math.max(5, r.weight - 10), title: `Alléger « ${def.name} »`, rationale: "", evidence: { fraudes: r.fraud, legitimes: r.legit, precision: Math.round(precision * 100) } });
    }
  }
  // Seuil : le plus haut qui attrape TOUTES les fraudes confirmées (une fraude manquée coûte plus cher)
  const fraudScores = samples.filter((s) => s.label === "fraud").map((s) => s.score);
  if (fraudScores.length >= 2) {
    const minFraud = Math.min(...fraudScores);
    const safe = Math.max(25, Math.min(55, Math.floor((minFraud - 5) / 5) * 5));
    const fpAt = (t: number) => samples.filter((s) => s.label === "legit" && s.score >= t).length;
    if (minFraud < threshold) {
      proposals.push({ key: "t", kind: "threshold", rule_code: null, current_value: threshold, suggested_value: safe, title: `Abaisser le seuil d'alerte à ${safe}`, rationale: "", evidence: { fraude_la_plus_basse: minFraud, fraudes_sous_le_seuil: fraudScores.filter((s) => s < threshold).length } });
    } else if (safe > threshold && fpAt(safe) < fpAt(threshold)) {
      proposals.push({ key: "t", kind: "threshold", rule_code: null, current_value: threshold, suggested_value: safe, title: `Relever le seuil d'alerte à ${safe}`, rationale: "", evidence: { fausses_alertes_evitees: fpAt(threshold) - fpAt(safe), fraude_la_plus_basse: minFraud } });
    }
  }

  // Explications : par défaut des textes calculés ; l'agent les reformule s'il est disponible
  for (const p of proposals) p.rationale = templateRationale(p);
  let engine: "stats" | "llm" = "stats";
  let summary = templateSummary(samples.length, P, N, tp, fp, proposals.length);
  const llm = await explainWithAgent({ samples: samples.length, P, N, threshold, tp, fp, perRule, proposals });
  if (llm) {
    engine = "llm";
    summary = llm.summary || summary;
    for (const p of proposals) p.rationale = llm.rationales[p.key] || p.rationale;
    for (const idea of llm.ideas.slice(0, 3)) proposals.push({ key: `i:${idea.title}`, kind: "idea", rule_code: null, current_value: null, suggested_value: null, title: idea.title.slice(0, 200), rationale: idea.why.slice(0, 1200), evidence: {} });
  }

  // --- Enregistrement (les anciennes propositions non décidées sont remplacées) ---
  const { data: training } = await db
    .from("agent_trainings")
    .insert({ organization_id: organizationId, started_by: startedBy, engine, positives: P, negatives: N, analysed: invs?.length ?? 0, summary: summary.slice(0, 2000), metrics: { threshold, tp, fp, fn: P - tp, perRule } })
    .select("id")
    .single();
  if (!training) throw new Error("Enregistrement de l'entraînement impossible");
  await db.from("rule_suggestions").update({ status: "dismissed", decided_at: new Date().toISOString() }).eq("organization_id", organizationId).eq("status", "proposed");
  if (proposals.length)
    await db.from("rule_suggestions").insert(
      proposals.map((p) => ({ organization_id: organizationId, training_id: training.id, kind: p.kind, rule_code: p.rule_code, current_value: p.current_value, suggested_value: p.suggested_value, title: p.title, rationale: p.rationale.slice(0, 1200), evidence: p.evidence })),
    );
  return { trainingId: training.id, engine, positives: P, negatives: N, proposals: proposals.length, summary };
}

function templateRationale(p: Proposal) {
  const e = p.evidence as Record<string, number>;
  if (p.kind === "weight" && (p.suggested_value ?? 0) > (p.current_value ?? 0)) return `Déclenchée sur ${e.fraudes} fraudes confirmées et ${e.legitimes} cas légitimes : quand elle sonne, c'est presque toujours une fraude. Un poids plus fort fera monter ces situations plus vite.`;
  if (p.kind === "weight") return `Déclenchée sur ${e.legitimes} cas légitimes pour ${e.fraudes} fraude(s) : elle crée surtout de fausses alertes. Un poids plus faible la garde en appoint sans déranger l'équipe.`;
  if (p.kind === "disable") return `Déclenchée ${e.legitimes} fois, jamais sur une fraude confirmée. La mettre en pause réduit le bruit ; vous pourrez la réactiver à tout moment.`;
  if (p.kind === "threshold" && (p.suggested_value ?? 0) < (p.current_value ?? 0)) return `${e.fraudes_sous_le_seuil} fraude(s) confirmée(s) avaient un score sous le seuil actuel. Un seuil plus bas les aurait signalées.`;
  return `Toutes vos fraudes confirmées avaient au moins ${e.fraude_la_plus_basse} : relever le seuil aurait évité ${e.fausses_alertes_evitees} fausse(s) alerte(s) sans en manquer aucune.`;
}

function templateSummary(n: number, P: number, N: number, tp: number, fp: number, k: number) {
  if (!n) return "Pas encore assez de décisions pour apprendre : traitez quelques alertes (fraude ou légitime) puis relancez l'entraînement.";
  return `${n} cas appris (${P} fraude${P > 1 ? "s" : ""} confirmée${P > 1 ? "s" : ""}, ${N} cas légitime${N > 1 ? "s" : ""}). Avec le réglage actuel, ${tp} fraude${tp > 1 ? "s" : ""} sur ${P} sont signalée${tp > 1 ? "s" : ""} et ${fp} cas légitime${fp > 1 ? "s ont" : " a"} déclenché une alerte. ${k ? `${k} proposition${k > 1 ? "s" : ""} de réglage.` : "Aucun changement à proposer pour l'instant."}${n < 20 ? " Peu de données : les propositions restent prudentes." : ""}`;
}

const AgentExplanation = z.object({
  summary: z.string().describe("Deux phrases pour un dirigeant : ce que l'agent a appris du réglage actuel"),
  rationales: z.array(z.object({ key: z.string(), text: z.string().describe("Une phrase claire qui justifie la proposition") })),
  ideas: z.array(z.object({ title: z.string(), why: z.string() })).describe("Au plus trois idées de règles nouvelles, seulement si les compteurs le justifient"),
});

async function explainWithAgent(stats: Record<string, unknown> & { proposals: Proposal[] }) {
  const claude = getClaude();
  if (!claude) return null;
  try {
    const res = await claude.beta.messages.parse({
      model: AI_MODEL,
      max_tokens: 3000,
      ...LLM_DEFAULTS,
      output_config: { effort: "low", format: betaZodOutputFormat(AgentExplanation) },
      system: [{ type: "text", text: agentPrompt("trainer"), cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `Statistiques et propositions calculées (JSON) :\n${JSON.stringify({ ...stats, proposals: stats.proposals.map(({ key, kind, rule_code, current_value, suggested_value, title, evidence }) => ({ key, kind, rule_code, current_value, suggested_value, title, evidence })) })}` }],
    });
    const o = res.parsed_output;
    if (res.stop_reason === "refusal" || !o) return null;
    return { summary: o.summary.slice(0, 600), rationales: Object.fromEntries(o.rationales.map((r) => [r.key, r.text.slice(0, 600)])), ideas: o.ideas };
  } catch (e) {
    console.error("[entraîneur] explication indisponible :", (e as Error).message);
    return null;
  }
}
