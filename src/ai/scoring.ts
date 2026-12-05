import type { Finding, RiskLevel } from "./types";

/**
 * FORMULE DE RISQUE (déterministe et explicable) :
 *
 *   dimension = min(100, somme des poids des signaux de cette dimension)
 *   combiné   = 1 − (1 − 0,6·N)(1 − 0,4·P)(1 − 0,4·E)      (N, P, E ∈ [0,1])
 *   score     = max(combiné × 100, Réputation)
 *
 * - Une seule dimension élevée ne suffit pas à déclencher une alerte forte.
 * - Plusieurs dimensions ensemble (nouveau + urgent + gros montant) => alerte.
 * - Une réputation "liste noire" impose un plancher, quoi qu'il arrive.
 * Le LLM n'intervient PAS ici : il ne peut ni augmenter ni baisser le score.
 */
export function computeRisk(findings: Finding[]) {
  const sum = (d: Finding["dimension"]) =>
    Math.min(100, findings.filter((f) => f.dimension === d && f.outcome === "risk").reduce((s, f) => s + f.weight, 0));

  const novelty = sum("novelty");
  const pressure = sum("pressure");
  const stakes = sum("stakes");
  const reputation = sum("reputation");

  const combined = 1 - (1 - 0.6 * (novelty / 100)) * (1 - 0.4 * (pressure / 100)) * (1 - 0.4 * (stakes / 100));
  const score = Math.round(Math.max(combined * 100, reputation));

  return { score, level: riskLevel(score), novelty, pressure, stakes, reputation };
}

export function riskLevel(score: number): RiskLevel {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 40) return "medium";
  if (score >= 20) return "low";
  return "none";
}

/** Seuil d'alerte : en dessous, on n'interrompt personne (zéro friction). */
export const ALERT_THRESHOLD = 40;

export const LEVEL_LABELS: Record<RiskLevel, string> = {
  none: "Aucun risque détecté",
  low: "Risque faible",
  medium: "À vérifier",
  high: "Risque élevé",
  critical: "Risque critique",
};
