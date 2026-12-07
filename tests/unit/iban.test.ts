import { describe, expect, it } from "vitest";
import { formatIban, ibanCountry, ibanWithKey, isValidIban, maskIban, normalizeIban } from "@/lib/iban";
import { fakeForeignIban } from "@/lib/demo-iban";
import { ibanHint } from "@/lib/smart-fields";

// IBAN d'exemple publiés par les registres (ISO 13616 / SWIFT), aucun compte réel visé.
const FR = "FR7630006000011234567890189";
const DE = "DE89370400440532013000";

describe("IBAN", () => {
  it("normalise espaces et casse", () => {
    expect(normalizeIban(" fr76 3000 6000 0112 3456 7890 189 ")).toBe(FR);
  });

  it("valide la clé modulo 97", () => {
    expect(isValidIban(FR)).toBe(true);
    expect(isValidIban(DE)).toBe(true);
    expect(isValidIban("FR7630006000011234567890188")).toBe(false);
    expect(isValidIban("FR76")).toBe(false);
    expect(isValidIban("")).toBe(false);
  });

  it("reconstruit la clé de contrôle", () => {
    expect(ibanWithKey("FR", FR.slice(4))).toBe(FR);
    expect(ibanWithKey("de", DE.slice(4))).toBe(DE);
  });

  it("génère des IBAN de démo valides et étrangers", () => {
    for (let i = 0; i < 20; i++) {
      const iban = fakeForeignIban();
      expect(iban.startsWith("LT")).toBe(true);
      expect(iban).toHaveLength(20);
      expect(isValidIban(iban)).toBe(true);
    }
  });

  it("masque, met en forme et donne le pays", () => {
    expect(maskIban(FR)).toBe("FR76 •••• •••• 0189");
    expect(maskIban("FR76 12")).toBe("FR7612");
    expect(formatIban(FR)).toBe("FR76 3000 6000 0112 3456 7890 189");
    expect(ibanCountry(DE)).toBe("DE");
  });
});

describe("aide de saisie IBAN", () => {
  it("signale un compte étranger valide", () => {
    expect(ibanHint(DE)).toMatchObject({ valid: true, foreign: true, tone: "warn" });
  });

  it("accepte un IBAN français valide", () => {
    expect(ibanHint(FR)).toMatchObject({ valid: true, foreign: false, tone: "ok" });
  });

  it("propose la correction d'une inversion de deux caractères", () => {
    const swapped = FR.slice(0, 15) + FR[16] + FR[15] + FR.slice(17); // « 23 » devient « 32 »
    const hint = ibanHint(swapped);
    expect(hint?.valid).toBe(false);
    expect(hint?.suggestion?.replace(/\s/g, "")).toBe(FR);
  });

  it("compte les caractères manquants", () => {
    expect(ibanHint("FR76 3000")?.message).toMatch(/manquants/);
  });
});
