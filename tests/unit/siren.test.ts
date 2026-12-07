import { describe, expect, it } from "vitest";
import { isValidSiren, looksLikeSiren, normalizeSiren } from "@/lib/siren";
import { vatFromSiren } from "@/core/lookups/vat";

describe("SIREN", () => {
  it("vérifie la clé de Luhn", () => {
    expect(isValidSiren("552100554")).toBe(true);
    expect(isValidSiren("552 100 554")).toBe(true);
    expect(isValidSiren("552100555")).toBe(false);
    expect(isValidSiren("123456789")).toBe(false);
  });

  it("refuse ce qui n'a pas 9 chiffres", () => {
    expect(isValidSiren("55210055")).toBe(false);
    expect(isValidSiren("5521005544")).toBe(false);
    expect(isValidSiren("55210055A")).toBe(false);
    expect(isValidSiren("")).toBe(false);
  });

  it("reconnaît la forme sans juger la clé", () => {
    expect(looksLikeSiren("123456789")).toBe(true);
    expect(looksLikeSiren("12345678")).toBe(false);
    expect(looksLikeSiren(null)).toBe(false);
    expect(looksLikeSiren(undefined)).toBe(false);
    expect(normalizeSiren(" 552 100 554 ")).toBe("552100554");
  });

  it("calcule le numéro de TVA intracommunautaire", () => {
    // Exemple de la documentation fiscale : SIREN 303 265 045 → FR 40 303 265 045
    expect(vatFromSiren("303265045")).toBe("FR40303265045");
    expect(vatFromSiren("000000097")).toBe("FR12000000097");
  });
});
