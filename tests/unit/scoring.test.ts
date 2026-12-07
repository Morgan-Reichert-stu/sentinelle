import { describe, expect, it } from "vitest";
import { ALERT_THRESHOLD, computeRisk, riskLevel } from "@/ai/scoring";
import { buildRuleSet } from "@/ai/rules/engine";
import { DEFAULT_RULES } from "@/ai/rules/defaults";
import { VIGILANCE, vigilanceFor } from "@/ai/vigilance";
import type { Dimension, Finding } from "@/ai/types";

const risk = (dimension: Dimension, weight: number, code = `${dimension}.${weight}`): Finding => ({
  code,
  label: code,
  outcome: "risk",
  tool: "test",
  dimension,
  weight,
});

describe("computeRisk (formule déterministe)", () => {
  it("vaut 0 sans signal", () => {
    expect(computeRisk([])).toMatchObject({ score: 0, level: "none" });
  });

  it("ignore les signaux qui ne sont pas des risques", () => {
    const info: Finding = { ...risk("novelty", 90), outcome: "info" };
    const pass: Finding = { ...risk("pressure", 90), outcome: "pass" };
    expect(computeRisk([info, pass]).score).toBe(0);
  });

  it("une seule dimension forte ne suffit pas à une alerte forte", () => {
    // Nouveauté plafonnée à 100 → 60 au maximum
    expect(computeRisk([risk("novelty", 80), risk("novelty", 80)]).score).toBe(60);
    expect(computeRisk([risk("pressure", 100)]).score).toBe(40);
    expect(computeRisk([risk("stakes", 100)]).score).toBe(40);
  });

  it("plusieurs dimensions ensemble donnent une alerte critique", () => {
    const r = computeRisk([risk("novelty", 100), risk("pressure", 100), risk("stakes", 100)]);
    // 1 − 0,4 × 0,6 × 0,6 = 0,856
    expect(r.score).toBe(86);
    expect(r.level).toBe("critical");
  });

  it("la réputation impose un plancher", () => {
    const r = computeRisk([risk("reputation", 90), risk("pressure", 10)]);
    expect(r.score).toBe(90);
    expect(r.reputation).toBe(90);
  });

  it("est monotone : ajouter un risque ne fait jamais baisser le score", () => {
    const base = [risk("novelty", 35), risk("pressure", 20)];
    const before = computeRisk(base).score;
    for (const d of ["novelty", "pressure", "stakes", "reputation"] as const) {
      expect(computeRisk([...base, risk(d, 15)]).score).toBeGreaterThanOrEqual(before);
    }
  });

  it("classe les niveaux aux bons seuils", () => {
    expect([0, 19, 20, 39, 40, 59, 60, 79, 80, 100].map(riskLevel)).toEqual([
      "none",
      "none",
      "low",
      "low",
      "medium",
      "medium",
      "high",
      "high",
      "critical",
      "critical",
    ]);
    expect(ALERT_THRESHOLD).toBe(40);
  });
});

describe("moteur de règles", () => {
  const rules = buildRuleSet([]);
  const code = DEFAULT_RULES[0].code;

  it("donne poids et dimension de la règle par défaut", () => {
    const f = rules.evaluate("tool", { code, label: "x", outcome: "risk" });
    expect(f).toMatchObject({ tool: "tool", dimension: DEFAULT_RULES[0].dimension, weight: DEFAULT_RULES[0].weight, outcome: "risk" });
  });

  it("un signal sans règle reste une information sans poids", () => {
    const f = rules.evaluate("tool", { code: "inconnu.code", label: "x", outcome: "risk" });
    expect(f).toMatchObject({ outcome: "info", weight: 0, dimension: null });
  });

  it("un signal « pass » ne pèse rien", () => {
    expect(rules.evaluate("tool", { code, label: "x", outcome: "pass" }).weight).toBe(0);
  });

  it("applique les personnalisations de l'entreprise", () => {
    const custom = buildRuleSet([{ code, is_enabled: true, weight: 5, params: null }]);
    expect(custom.evaluate("t", { code, label: "x", outcome: "risk" }).weight).toBe(5);

    const off = buildRuleSet([{ code, is_enabled: false, weight: 50, params: null }]);
    expect(off.evaluate("t", { code, label: "x", outcome: "risk" })).toMatchObject({ outcome: "info", weight: 0 });
  });

  it("fusionne les paramètres sans perdre ceux par défaut", () => {
    const young = DEFAULT_RULES.find((r) => r.code === "domain.young")!;
    expect(buildRuleSet([]).param("domain.young", "maxAgeDays", 0)).toBe(young.params!.maxAgeDays);
    const custom = buildRuleSet([{ code: "domain.young", is_enabled: true, weight: young.weight, params: { maxAgeDays: 7 } }]);
    expect(custom.param("domain.young", "maxAgeDays", 0)).toBe(7);
    expect(custom.param("absent", "x", 12)).toBe(12);
  });

  it("ignore une personnalisation d'une règle inconnue", () => {
    expect(buildRuleSet([{ code: "inconnu", is_enabled: true, weight: 99, params: null }]).get("inconnu")).toBeUndefined();
  });

  it("toutes les règles par défaut ont un code unique et un poids entre 0 et 100", () => {
    const codes = DEFAULT_RULES.map((r) => r.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const r of DEFAULT_RULES) {
      expect(r.weight).toBeGreaterThanOrEqual(0);
      expect(r.weight).toBeLessThanOrEqual(100);
    }
  });
});

describe("niveaux de vigilance", () => {
  it("Détendu 55 / Équilibré 40 / Strict 25", () => {
    expect(VIGILANCE.map((v) => [v.label, v.threshold])).toEqual([
      ["Détendu", 55],
      ["Équilibré", 40],
      ["Strict", 25],
    ]);
    expect(vigilanceFor(40)?.id).toBe("balanced");
    expect(vigilanceFor(33)).toBeNull();
  });
});
