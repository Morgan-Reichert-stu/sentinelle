import { describe, expect, it } from "vitest";
import { alertItem, brief, describeAudit, mask, mergeActivity, proposalItem, stepItem, toolItem } from "@/core/pool/activity-model";

describe("fil d'activité des agents", () => {
  it("masque les IBAN, avec ou sans espaces, et laisse le reste intact", () => {
    expect(mask("IBAN LT12 7330 0012 3456 7890 inconnu")).toBe("IBAN LT12 •••• 7890 inconnu");
    expect(mask("FR7630006000011234567890189")).toBe("FR76 •••• 0189");
    expect(mask("Domaine créé il y a 4 jours")).toBe("Domaine créé il y a 4 jours");
    expect(mask(null)).toBeNull();
  });
  it("journal d'audit : notifications lisibles, sans numéro ni nom ; actions hors sujet ignorées", () => {
    expect(describeAudit("agent.notify_member", { agent: "leader", phone: true })).toMatchObject({ agent: "leader", tone: "info" });
    expect(describeAudit("agent.notify_member", { phone: false })!.detail).toBe("Notification dans Sentinelle.");
    expect(describeAudit("alert.call_placed", null)).toMatchObject({ agent: "leader", tone: "bad" });
    expect(describeAudit("assistant.message", { via: "sms" })!.title).toContain("SMS");
    expect(describeAudit("payment.approved", {})).toBeNull();
  });
  it("alerte, constat, exécution et proposition : nature, ton et lien", () => {
    expect(alertItem({ id: "a1", title: "Virement vers FR7630006000011234567890189", level: "critical", created_at: "2026-12-06T10:00:00Z" })).toMatchObject({ kind: "notification", tone: "bad", link: "/a-traiter?alert=a1", detail: "Virement vers FR76 •••• 0189" });
    expect(stepItem({ id: 7, agent: "payment_guard", tool: "check_iban", label: "IBAN inconnu", outcome: "fail", created_at: "2026-12-06T10:00:01Z" })).toMatchObject({ id: "step-7", kind: "finding", tone: "bad", detail: "outil check_iban" });
    expect(stepItem({ id: 8, agent: "leader", tool: "leader", label: "Clôture", outcome: "info", created_at: "x" }).detail).toBeNull();
    expect(toolItem({ id: "t1", tool_code: "check_iban", status: "ok", result_summary: "1 constat", duration_ms: 42, called_at: "x" }, "payment_guard")).toMatchObject({ kind: "execution", tone: "info", detail: "1 constat · 42 ms" });
    expect(toolItem({ id: "t2", tool_code: "hold_payment", status: "denied", result_summary: null, duration_ms: null, called_at: "x" }, null)).toMatchObject({ tone: "bad", title: "Outil refusé : hold_payment" });
    expect(proposalItem({ id: "p1", action: "call_back", reason: "Rappeler", status: "proposed", created_at: "x" }, "Contre-appel", "reviewer")).toMatchObject({ kind: "proposal", tone: "warn", link: "/a-traiter", title: "Proposition : Contre-appel · attend votre décision" });
  });
  it("ligne de fil : balisage retiré, texte long coupé sur un mot", () => {
    expect(brief("**Ce que montre** l'alerte\n(niveau élevé)")).toBe("Ce que montre l'alerte (niveau élevé)");
    const long = brief("mot ".repeat(100));
    expect(long.length).toBeLessThanOrEqual(181);
    expect(long.endsWith("mot…")).toBe(true);
  });
  it("fusion : plus récent d'abord, sans doublon, borné", () => {
    const it = (id: string, at: string) => ({ id, at, kind: "finding" as const, agent: null, title: id, detail: null, tone: "info" as const, link: null });
    const merged = mergeActivity([[it("a", "2026-01-01"), it("b", "2026-01-03")], [it("c", "2026-01-02"), it("a", "2026-01-01")]], 2);
    expect(merged.map((i) => i.id)).toEqual(["b", "c"]);
  });
});
