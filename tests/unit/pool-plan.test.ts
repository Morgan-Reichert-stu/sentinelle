import { describe, expect, it } from "vitest";
import {
  AGENT_LABELS,
  alertDecision,
  candidateAttacks,
  chooseProposals,
  DISPLAY_ORDER,
  inferAttackType,
  maskIbans,
  planSpecialists,
  publicText,
  SPECIALISTS,
  TOOL_OWNER,
} from "@/ai/pool/plan";
import { DEFAULT_RULES } from "@/ai/rules/defaults";

// Noms des outils d'analyse, dans l'ordre de src/ai/tools/index.ts (fichier lu tel quel :
// importer les outils chargerait toute la chaîne serveur).
import { readFileSync } from "node:fs";
const toolOrder = (() => {
  const src = readFileSync("src/ai/tools/index.ts", "utf8");
  const list = src.match(/export const TOOLS: Tool\[\] = \[([^\]]+)\]/)![1];
  const varToName: Record<string, string> = {};
  for (const file of ["message", "sender", "finance", "context-checks", "network", "legal", "honeypot"]) {
    const code = readFileSync(`src/ai/tools/${file}.ts`, "utf8");
    for (const m of code.matchAll(/export const (\w+): Tool = \{\s*name: "(\w+)"/g)) varToName[m[1]] = m[2];
  }
  return list.split(",").map((v) => varToName[v.trim()]);
})();

describe("répartition des outils entre agents", () => {
  it("chaque outil d'analyse a exactement un agent propriétaire", () => {
    expect(toolOrder).toHaveLength(10);
    for (const t of toolOrder) expect(TOOL_OWNER[t], t).toBeDefined();
    expect(Object.keys(TOOL_OWNER).sort()).toEqual([...toolOrder].sort());
  });

  it("les outils qui enrichissent la situation appartiennent au premier spécialiste", () => {
    // check_sender (tiers, collègue usurpé) et analyze_message (montant, IBAN) écrivent la situation
    expect(TOOL_OWNER.check_sender).toBe(SPECIALISTS[0]);
    expect(TOOL_OWNER.analyze_message).toBe(SPECIALISTS[0]);
  });

  it("l'ordre des spécialistes respecte l'ordre des outils (aucune dépendance inversée)", () => {
    const rank = (t: string) => SPECIALISTS.indexOf(TOOL_OWNER[t]);
    // un outil d'un spécialiste plus tôt ne doit jamais dépendre d'un outil placé avant lui dans TOOLS
    // et possédé par un spécialiste plus tardif qui modifierait la situation
    const writers = ["check_sender", "analyze_message"];
    for (const t of toolOrder) for (const w of writers) if (toolOrder.indexOf(w) < toolOrder.indexOf(t)) expect(rank(w)).toBeLessThanOrEqual(rank(t));
  });
});

describe("plan du tri", () => {
  it("un mail mobilise les trois spécialistes, dans l'ordre", () => {
    expect(planSpecialists("email")).toEqual(["email_analyst", "identity_verifier", "payment_guard"]);
  });
  it("un virement, une facture ou un IBAN se passent de l'analyste mail", () => {
    for (const k of ["payment", "invoice", "bank_account_change"] as const) expect(planSpecialists(k)).not.toContain("email_analyst");
  });
  it("chaque type de situation a des pistes d'attaque de la bibliothèque", () => {
    for (const k of ["email", "payment", "invoice", "bank_account_change"] as const) {
      const ids = candidateAttacks(k);
      expect(ids.length).toBeGreaterThan(0);
      for (const id of ids) expect(id).toMatch(/^ATK-\d{2}$/);
    }
  });
});

describe("type d'attaque déduit des règles", () => {
  it("rien sans signal", () => expect(inferAttackType("email", [])).toBeNull());
  it("hameçonnage", () => expect(inferAttackType("email", ["message.credential_request", "domain.young"])).toBe("ATK-15"));
  it("fraude au président", () => {
    expect(inferAttackType("email", ["identity.member_impersonation"])).toBe("ATK-02");
    expect(inferAttackType("email", ["message.confidentiality", "message.payment_request"])).toBe("ATK-02");
  });
  it("injection d'instructions : passe avant tout le reste", () => expect(inferAttackType("email", ["message.agent_injection", "message.bank_change_request", "message.credential_request"])).toBe("ATK-14"));
  it("faux avis d'affacturage", () => expect(inferAttackType("email", ["message.factoring_notice", "message.bank_change_request", "iban.mentioned_unknown"])).toBe("ATK-03"));
  it("voix imitée : appel invoqué + dirigeant + virement ; sans appel, fraude au président", () => {
    expect(inferAttackType("email", ["message.call_reference", "identity.member_impersonation", "message.payment_request"])).toBe("ATK-12");
    expect(inferAttackType("email", ["identity.member_impersonation", "message.payment_request"])).toBe("ATK-02");
  });
  it("faux RIB", () => expect(inferAttackType("email", ["message.bank_change_request", "domain.lookalike"])).toBe("ATK-01"));
  it("facture falsifiée", () => expect(inferAttackType("invoice", ["iban.mentioned_unknown"])).toBe("ATK-04"));
  it("domaine sosie seul", () => expect(inferAttackType("email", ["domain.lookalike"])).toBe("ATK-27"));
  it("tous les codes utilisés existent dans les règles", () => {
    const codes = new Set(DEFAULT_RULES.map((r) => r.code));
    const src = readFileSync("src/ai/pool/plan.ts", "utf8");
    for (const m of src.matchAll(/has\("([a-z_.]+)"\)/g)) expect(codes.has(m[1]), m[1]).toBe(true);
  });
});

describe("propositions (jamais exécutées, toujours à valider)", () => {
  const base = { entityType: "email", entityId: "e1", score: 70, callbackContactId: "c1", callbackName: "Élodie Faure" };
  it("aucune proposition si les règles ne jugent pas la situation à risque", () => {
    expect(chooseProposals({ ...base, kind: "email", risky: false })).toEqual([]);
  });
  it("mail à risque : contre-appel au numéro connu", () => {
    const p = chooseProposals({ ...base, kind: "email", risky: true });
    expect(p.map((x) => x.action)).toEqual(["call_back"]);
    expect(p[0].entityId).toBe("c1");
    expect(p[0].reason).toContain("jamais celui du message");
  });
  it("virement à risque : mise en attente + vérification par un responsable sans contact connu", () => {
    const p = chooseProposals({ ...base, kind: "payment", risky: true, callbackContactId: null, callbackName: null });
    expect(p.map((x) => x.action)).toEqual(["hold_payment", "escalate_to_manager"]);
  });
  it("fraude au président : contre-appel du collègue usurpé sur son numéro habituel", () => {
    const p = chooseProposals({ ...base, kind: "email", risky: true, callbackContactId: null, callbackMemberId: "m1", callbackName: "Camille Laurent" });
    expect(p.map((x) => [x.action, x.entityType, x.entityId])).toEqual([["call_back", "organization_members", "m1"]]);
    expect(p[0].reason).toContain("numéro habituel");
  });
  it("risque critique : signalement à la base de menaces en plus", () => {
    const p = chooseProposals({ ...base, kind: "bank_account_change", risky: true, score: 85 });
    expect(p.map((x) => x.action)).toEqual(["hold_bank_account", "call_back", "report_to_threat_base"]);
  });
  it("aucune proposition ne touche directement l'argent ou les données de référence", () => {
    const all = (["email", "payment", "invoice", "bank_account_change"] as const).flatMap((kind) => chooseProposals({ ...base, kind, risky: true, score: 90 }));
    for (const p of all) expect(["hold_payment", "hold_bank_account", "call_back", "escalate_to_manager", "report_to_threat_base"]).toContain(p.action);
  });
});

describe("texte public", () => {
  it("masque un IBAN avec ou sans espaces", () => {
    expect(maskIbans("Nouvel IBAN : LT12 7330 0012 3456 7890")).toBe("Nouvel IBAN : LT12 •••• 7890");
    expect(maskIbans("IBAN FR7630006000011234567890189 cité")).toBe("IBAN FR76 •••• 0189 cité");
  });
  it("masque téléphones et adresses mail", () => {
    const t = publicText("Appelez Élodie au 06 12 34 56 78 ou écrivez à elodie.faure@trr-transports.fr")!;
    expect(t).not.toContain("06 12 34 56 78");
    expect(t).not.toContain("elodie.faure@");
    expect(t).toContain("@trr-transports.fr");
  });
  it("laisse un texte sans donnée sensible intact", () => {
    expect(publicText("Domaine créé il y a 4 jours")).toBe("Domaine créé il y a 4 jours");
    expect(publicText(null)).toBeNull();
  });
});

describe("présentation", () => {
  it("7 agents affichés, chacun avec un nom français et une couleur", () => {
    expect(DISPLAY_ORDER).toHaveLength(7);
    expect(DISPLAY_ORDER[0]).toBe("leader");
    for (const a of DISPLAY_ORDER) expect(AGENT_LABELS[a].color).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe("décision d'alerte (les règles décident, échec = fermé)", () => {
  it("identique à l'ancien comportement quand l'analyse est complète", () => {
    expect(alertDecision({ score: 39, level: "low", threshold: 40, incomplete: false }).create).toBe(false);
    expect(alertDecision({ score: 45, level: "medium", threshold: 40, incomplete: false })).toEqual({ create: true, level: "medium" });
    // Vigilance « Strict » (25) : un risque faible alerte, au niveau « faible »
    expect(alertDecision({ score: 30, level: "low", threshold: 25, incomplete: false })).toEqual({ create: true, level: "low" });
    expect(alertDecision({ score: 0, level: "none", threshold: 25, incomplete: false }).create).toBe(false);
  });
  it("une analyse incomplète alerte toujours, au moins « à vérifier »", () => {
    expect(alertDecision({ score: 0, level: "none", threshold: 55, incomplete: true })).toEqual({ create: true, level: "medium" });
    expect(alertDecision({ score: 90, level: "critical", threshold: 40, incomplete: true })).toEqual({ create: true, level: "critical" });
  });
});
