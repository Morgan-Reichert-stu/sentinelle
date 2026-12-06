import { describe, expect, it } from "vitest";
import { alertSmsText, toE164 } from "@/core/notify/out-of-band";

describe("alerte hors messagerie (SMS / WhatsApp)", () => {
  it("numéros français et internationaux mis au format E.164", () => {
    expect(toE164("06 12 34 56 78")).toBe("+33612345678");
    expect(toE164("+33 6 12 34 56 78")).toBe("+33612345678");
    expect(toE164("0033612345678")).toBe("+33612345678");
    expect(toE164("01.23.45.67.89")).toBe("+33123456789");
  });
  it("numéro illisible ou absent : aucun envoi", () => {
    for (const v of ["", null, undefined, "12345", "abc", "+0612345678"]) expect(toE164(v)).toBeNull();
  });
  it("le message ne contient ni lien, ni montant, ni IBAN", () => {
    for (const level of ["low", "medium", "high", "critical", "inconnu"]) {
      const t = alertSmsText(level);
      expect(t).not.toMatch(/https?:|www\.|\.fr|\.com|€|\b[A-Z]{2}\d{2}/);
      expect(t).toContain("Sentinelle");
    }
  });
});
