import { describe, expect, it } from "vitest";
import { seal, unseal } from "@/core/integrations/secrets";

describe("chiffrement des jetons de connecteurs", () => {
  it("aller-retour, texte chiffré différent à chaque fois", () => {
    const a = seal("1//jeton-de-test");
    expect(a).not.toContain("jeton");
    expect(seal("1//jeton-de-test")).not.toBe(a);
    expect(unseal(a)).toBe("1//jeton-de-test");
  });
  it("un texte chiffré modifié est refusé", () => {
    const [iv, tag, data] = seal("secret").split(".");
    const forged = [iv, tag, Buffer.from("autre").toString("base64url") + data.slice(4)].join(".");
    expect(() => unseal(forged)).toThrow();
  });
});
