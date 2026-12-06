import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { AI_MODEL, getClaude, LLM_DEFAULTS } from "@/ai/core/llm";
import type { Skill, SkillContext } from "@/ai/skills";

/**
 * BOUCLE D'AGENT (reprise de la branche « agents ») — Claude choisit ses outils, le serveur
 * les exécute (boucle manuelle : chaque appel est contrôlé et borné à l'entreprise).
 *  - Le prompt système est stable (mis en cache) ; ce qui varie arrive dans les messages.
 *  - Un outil inconnu renvoie une erreur au modèle, jamais une exécution.
 *  - Refus du modèle, coupure ou panne : null → l'appelant garde sa réponse par règles.
 */
export type LoopCall = { name: string; input: Record<string, unknown>; ok: boolean; result: unknown };
export type LoopResult = { text: string; calls: LoopCall[]; usage: { input: number; output: number } };

type Msg = Anthropic.Beta.BetaMessageParam;

export async function runAgentLoop(opts: {
  system: string;
  /** Consignes variables (page en cours, date) : après le préfixe mis en cache. */
  extraSystem?: string;
  messages: Msg[];
  skills: Skill[];
  ctx: SkillContext;
  maxTurns?: number;
}): Promise<LoopResult | null> {
  const claude = getClaude();
  if (!claude) return null;
  const byName = new Map(opts.skills.map((s) => [s.name, s]));
  const tools = opts.skills.map((s) => ({ name: s.name, description: s.description, input_schema: s.input_schema, strict: true }));
  const messages: Msg[] = [...opts.messages];
  const calls: LoopCall[] = [];
  const usage = { input: 0, output: 0 };
  try {
    for (let turn = 0; turn < (opts.maxTurns ?? 5); turn++) {
      const res = await claude.beta.messages.create({
        model: AI_MODEL,
        max_tokens: 2000,
        ...LLM_DEFAULTS,
        output_config: { effort: "low" },
        system: [
          { type: "text", text: opts.system, cache_control: { type: "ephemeral" } },
          ...(opts.extraSystem ? [{ type: "text" as const, text: opts.extraSystem }] : []),
        ],
        tools,
        messages,
      });
      usage.input += res.usage?.input_tokens ?? 0;
      usage.output += res.usage?.output_tokens ?? 0;
      if (res.stop_reason === "refusal" || res.stop_reason === "max_tokens") return null;
      const uses = res.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      if (res.stop_reason !== "tool_use" || !uses.length) {
        const text = res.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
        return text ? { text, calls, usage } : null;
      }
      messages.push({ role: "assistant", content: res.content });
      const results = [];
      for (const u of uses) {
        const skill = byName.get(u.name);
        const input = (u.input && typeof u.input === "object" ? u.input : {}) as Record<string, unknown>;
        if (!skill) {
          calls.push({ name: u.name, input, ok: false, result: "outil non accordé" });
          results.push({ type: "tool_result" as const, tool_use_id: u.id, content: "Cet outil n'est pas disponible pour toi.", is_error: true });
          continue;
        }
        try {
          const result = await skill.run(opts.ctx, input);
          calls.push({ name: u.name, input, ok: true, result });
          results.push({ type: "tool_result" as const, tool_use_id: u.id, content: JSON.stringify(result ?? null).slice(0, 6000) });
        } catch (e) {
          calls.push({ name: u.name, input, ok: false, result: (e as Error).message });
          results.push({ type: "tool_result" as const, tool_use_id: u.id, content: "L'outil a échoué. Dis-le simplement, sans inventer de résultat.", is_error: true });
        }
      }
      messages.push({ role: "user", content: results });
    }
    return null; // trop de tours : on préfère la réponse par règles
  } catch (e) {
    console.error("[agents] boucle Claude indisponible :", (e as Error).message);
    return null;
  }
}
