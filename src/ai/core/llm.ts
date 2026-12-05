import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { AnthropicBeta } from "@anthropic-ai/sdk/resources/beta/beta";
import { env } from "@/lib/env";

/**
 * Accès au modèle Claude. Si aucune clé n'est configurée, renvoie null :
 * l'IA fonctionne alors en MODE DÉGRADÉ (règles + heuristiques + textes types).
 * Le produit ne dépend jamais du LLM pour décider : il s'en sert pour
 * comprendre les textes et expliquer.
 */
let client: Anthropic | null = null;

export function getClaude(): Anthropic | null {
  if (!env.ANTHROPIC_API_KEY) return null;
  client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 60_000, maxRetries: 2 });
  return client;
}

export const AI_MODEL = env.AI_MODEL;

/** Options communes : repli serveur automatique si le modèle refuse une requête. */
export const LLM_DEFAULTS: { betas: AnthropicBeta[]; fallbacks: "default" } = {
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default",
};
