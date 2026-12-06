import { describe, expect, it } from "vitest";
import { buildScenarioMail, ltIban, mutateDomain, SCENARIOS } from "@/core/demo/scenarios";
import { isValidIban } from "@/lib/iban";

const supplier = { name: "Transports Rapides du Rhône", email_domains: ["trr-transports.fr"], contacts: [{ full_name: "Élodie Faure", email: "elodie@trr-transports.fr" }] };
const input = { supplier, boss: { full_name: "Julien Moreau" }, recipientFirstName: "Sophie", orgEmailDomains: ["nova-services.fr"] };

describe("scénarios de démonstration", () => {
  it("domaine sosie crédible", () => {
    expect(mutateDomain("trr-transports.fr")).toBe("trr-transport.fr");
    expect(mutateDomain("nova.fr")).not.toBe("nova.fr");
  });

  it("IBAN lituanien fictif mais valide", () => {
    for (let i = 0; i < 20; i++) expect(isValidIban(ltIban())).toBe(true);
  });

  it("faux RIB : domaine sosie, IBAN étranger, pression", () => {
    const m = buildScenarioMail({ ...input, scenario: "fake_rib" });
    expect(m.from_address).toBe("comptabilite@trr-transport.fr");
    expect(m.body_text).toMatch(/Nouvel IBAN : LT\d{2}/);
    expect(m.body_text).toContain("avant vendredi");
  });

  it("fraude au président : nom du dirigeant, réponse vers une messagerie grand public", () => {
    const m = buildScenarioMail({ ...input, scenario: "ceo_fraud" });
    expect(m.from_name).toBe("Julien Moreau");
    expect(m.reply_to).toBe("julien.moreau.direction@gmail.com");
    expect(m.body_text).toContain("confidentielle");
  });

  it("mail légitime : vrai contact, authentification réussie", () => {
    const m = buildScenarioMail({ ...input, scenario: "legit" });
    expect(m.from_address).toBe("elodie@trr-transports.fr");
    expect(m.headers).toMatchObject({ spf: "pass", dkim: "pass", dmarc: "pass" });
  });

  it("chaque scénario produit un mail complet, même sans fournisseur", () => {
    for (const scenario of SCENARIOS) {
      const m = buildScenarioMail({ ...input, supplier: null, scenario });
      expect(m.subject.length).toBeGreaterThan(0);
      expect(m.from_address).toContain("@");
    }
  });
});
