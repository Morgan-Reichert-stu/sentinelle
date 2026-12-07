import { describe, expect, it } from "vitest";
import { generateCandidates } from "@/core/protection/lookalike";
import { deconfuse, domainOf, levenshtein, splitDomain } from "@/ai/tools/lib/strings";

describe("domaines sosies", () => {
  const candidates = generateCandidates("trr-transports.fr");
  const domains = candidates.map((c) => c.domain);

  it("produit les variantes qu'un fraudeur enregistrerait", () => {
    expect(domains).toContain("trr-transport.fr"); // lettre oubliée
    expect(domains).toContain("trr-transports.com"); // autre extension
    expect(domains).toContain("trrtransports.fr"); // tiret retiré
    expect(domains).toContain("trr-transports-factures.fr"); // mot ajouté
  });

  it("n'inclut jamais le domaine d'origine ni de doublon, et reste syntaxiquement valide", () => {
    expect(domains).not.toContain("trr-transports.fr");
    expect(new Set(domains).size).toBe(domains.length);
    for (const d of domains) expect(d).toMatch(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/);
  });
});

describe("outils de comparaison de chaînes", () => {
  it("distance de Levenshtein", () => {
    expect(levenshtein("nova", "nova")).toBe(0);
    expect(levenshtein("nova", "nvoa")).toBe(2);
    expect(levenshtein("", "abc")).toBe(3);
  });
  it("neutralise les homoglyphes", () => {
    expect(deconfuse("rnicr0soft")).toBe("microsoft");
    expect(deconfuse("pa1ement")).toBe("palement");
    expect(deconfuse("Société")).toBe("societe");
  });
  it("découpe mail et domaine", () => {
    expect(domainOf("Julien@Nova.FR")).toBe("nova.fr");
    expect(domainOf("sans-arobase")).toBe("");
    expect(splitDomain("mail.dupont-sa.fr")).toEqual({ label: "dupont-sa", tld: "fr" });
  });
});
