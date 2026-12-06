import "server-only";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AI_MODEL, getClaude, LLM_DEFAULTS } from "@/ai/core/llm";
import { maskIbans } from "@/ai/pool/plan";
import { agentPrompt } from "@/ai/prompts";
import type { Finding } from "@/ai/types";

/**
 * RELECTEUR — second regard de Claude sur le dossier (constats + score des règles).
 * Il ne reçoit que les libellés des constats (jamais le texte du mail) et ne peut rien changer :
 * sa remarque s'ajoute à la trace pour la personne qui décidera. Sans clé ou en cas de panne : null.
 */
const Opinion = z.object({
  coherent: z.boolean().describe("true si les constats se tiennent entre eux et suffisent à comprendre le score"),
  missing: z.array(z.string()).describe("Vérifications manquantes, 3 au plus, quelques mots chacune ; liste vide si rien"),
  advice: z.string().describe("Une phrase de conseil pour la personne qui décidera"),
});

export async function secondOpinion(input: { kind: string; score: number; level: string; attack: string | null; findings: Finding[] }) {
  const claude = getClaude();
  if (!claude || !input.findings.length) return null;
  const facts = input.findings.filter((f) => f.outcome !== "info").map((f) => `- [${f.outcome === "risk" ? `ALERTE, poids ${f.weight}` : "OK"}] ${maskIbans(f.label)}`).join("\n");
  try {
    const res = await claude.beta.messages.parse({
      model: AI_MODEL,
      max_tokens: 2000,
      ...LLM_DEFAULTS,
      output_config: { effort: "low", format: betaZodOutputFormat(Opinion) },
      system: [{ type: "text", text: agentPrompt("reviewer"), cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `Type de situation : ${input.kind}\nScore des règles : ${input.score}/100 (${input.level})\nPiste d'attaque : ${input.attack ?? "aucune"}\nConstats des spécialistes :\n${facts || "- aucun constat"}` }],
    });
    const o = res.parsed_output;
    if (res.stop_reason === "refusal" || !o) return null;
    return { coherent: o.coherent, missing: o.missing.slice(0, 3).map((m) => m.slice(0, 120)), advice: o.advice.slice(0, 300), usage: { input: res.usage?.input_tokens ?? 0, output: res.usage?.output_tokens ?? 0 } };
  } catch (e) {
    console.error("[relecteur] second regard indisponible :", (e as Error).message);
    return null;
  }
}
