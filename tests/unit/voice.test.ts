import { describe, expect, it } from "vitest";
import { alertCallText, fromSpeech, gather, response, toSpeech } from "@/core/voice/spoken";

describe("voix : ce que dit la personne", () => {
  it("touches du clavier", () => {
    expect(fromSpeech("", "1")).toContain("attend");
    expect(fromSpeech("", "2")).toContain("virement");
    expect(fromSpeech("", "3")).toContain("score");
  });
  it("IBAN dicté par morceaux, lettres épelées", () => {
    expect(fromSpeech("vérifie F R 76 3000 6000 0112 3456 7890 189")).toBe("vérifie FR7630006000011234567890189");
  });
  it("adresse mail dictée", () => {
    expect(fromSpeech("compta arobase trr-transport point fr")).toBe("compta@trr-transport.fr");
  });
});

describe("voix : ce que lit Sentinelle", () => {
  it("sans émoticônes ni puces, numéros lus par paires", () => {
    const t = toSpeech("⚠️ Prudence\n• rappelez le 0612345678\n• vérifiez « À traiter »");
    expect(t).not.toMatch(/[⚠•«»]/u);
    expect(t).toContain("06 12 34 56 78");
  });
  it("IBAN lu par groupes de 4", () => expect(toSpeech("IBAN FR7630006000011234567890189")).toContain("FR76 3000 6000 0112 3456 7890 189"));
  it("TwiML échappé (pas d'injection de balises)", () => {
    const x = response(gather("https://a.fr/x?a=1&b=2", "<Hangup/> & bonjour", "Polly.Lea"));
    expect(x).toContain("&lt;Hangup/&gt; &amp; bonjour");
    expect(x).toContain("a=1&amp;b=2");
    expect(x.match(/<Hangup\/>/g)).toBeNull();
  });
  it("message d'alerte : aucune donnée sensible, et prévient qu'on ne demandera jamais de code", () => {
    const t = alertCallText("critical");
    expect(t).not.toMatch(/\d/);
    expect(t).toContain("jamais");
  });
});
