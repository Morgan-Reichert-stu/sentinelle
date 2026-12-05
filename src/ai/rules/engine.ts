import type { Finding, Signal, Dimension } from "@/ai/types";
import { DEFAULT_RULES, type RuleDefinition } from "./defaults";

export type RuleOverride = {
  code: string;
  is_enabled: boolean;
  weight: number;
  params: unknown;
};

export type RuleSet = {
  get(code: string): RuleDefinition | undefined;
  param(code: string, key: string, fallback: number): number;
  evaluate(tool: string, signal: Signal): Finding;
  all(): (RuleDefinition & { enabled: boolean })[];
};

/** Fusionne les règles par défaut avec les personnalisations de l'entreprise. */
export function buildRuleSet(overrides: RuleOverride[]): RuleSet {
  const byCode = new Map<string, RuleDefinition & { enabled: boolean }>();
  for (const r of DEFAULT_RULES) byCode.set(r.code, { ...r, enabled: true });
  for (const o of overrides) {
    const base = byCode.get(o.code);
    if (!base) continue;
    byCode.set(o.code, {
      ...base,
      enabled: o.is_enabled,
      weight: o.weight,
      params: { ...base.params, ...((o.params as Record<string, number>) ?? {}) },
    });
  }

  return {
    get: (code) => byCode.get(code),
    param: (code, key, fallback) => byCode.get(code)?.params?.[key] ?? fallback,
    all: () => [...byCode.values()],
    evaluate(tool, signal) {
      if (signal.outcome !== "risk") return { ...signal, tool, dimension: null, weight: 0 };
      const rule = byCode.get(signal.code);
      if (!rule || !rule.enabled) {
        // Signal sans règle active : affiché comme information, sans poids.
        return { ...signal, outcome: "info", tool, dimension: rule?.dimension ?? null, weight: 0 };
      }
      return { ...signal, tool, dimension: rule.dimension as Dimension, weight: rule.weight };
    },
  };
}
