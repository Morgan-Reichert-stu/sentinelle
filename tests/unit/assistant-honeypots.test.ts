import { describe, expect, it } from "vitest";
import { detectIntent } from "@/core/assistant/intents";
import { twilioSignature } from "@/core/assistant/whatsapp";
import { decoyIban, isDemoDecoy } from "@/core/honeypots/iban";
import { ibanHint } from "@/lib/smart-fields";

describe("assistant : compréhension des questions (sans IA)", () => {
  it("un identifiant collé = vérification", () => {
    expect(detectIntent("Est-ce que FR76 3000 6000 0112 3456 7890 189 est fiable ?")).toEqual({ kind: "check", value: "FR76 3000 6000 0112 3456 7890 189" });
    expect(detectIntent("j'ai reçu un mail de compta@trr-transport.fr, c'est normal ?")).toEqual({ kind: "check", value: "compta@trr-transport.fr" });
    expect(detectIntent("on m'appelle du 06 12 34 56 78")).toMatchObject({ kind: "check", value: "06 12 34 56 78" });
    expect(detectIntent("le site pro-banque-securite.com est vrai ?")).toEqual({ kind: "check", value: "pro-banque-securite.com" });
  });
  it("une victime passe avant tout, même avec un IBAN dans le message", () => {
    expect(detectIntent("J'ai déjà fait le virement, que faire ?").kind).toBe("incident");
    expect(detectIntent("j'ai payé sur FR76 3000 6000 0112 3456 7890 189").kind).toBe("incident");
    expect(detectIntent("je crois qu'on a été piratés").kind).toBe("incident");
  });
  it("à traiter, score, pièges, mode d'emploi, salutation", () => {
    expect(detectIntent("Qu'est-ce qui m'attend ?").kind).toBe("todo");
    expect(detectIntent("des alertes urgentes ?").kind).toBe("todo");
    expect(detectIntent("Notre score de résilience").kind).toBe("score");
    expect(detectIntent("on a des pièges ?").kind).toBe("traps");
    expect(detectIntent("Comment inviter un fournisseur ?")).toEqual({ kind: "howto", topic: "invite" });
    expect(detectIntent("comment vérifier un IBAN")).toEqual({ kind: "howto", topic: "verify" });
    expect(detectIntent("Bonjour").kind).toBe("greeting");
  });
  it("le reste interroge le contexte de l'entreprise", () => {
    expect(detectIntent("quels sont nos fournisseurs habituels")).toEqual({ kind: "context", query: "quels sont nos fournisseurs habituels" });
  });
});

describe("pièges : IBAN leurre", () => {
  it("IBAN français valide (clés justes), sur le code banque fictif 99999", () => {
    let seed = 0.3;
    for (let i = 0; i < 50; i++) {
      const iban = decoyIban(() => (seed = (seed * 9301 + 0.49297) % 1));
      expect(iban).toMatch(/^FR\d{2}99999\d{18}$/);
      expect(ibanHint(iban)?.valid, iban).toBe(true);
      expect(isDemoDecoy(iban)).toBe(true);
    }
    expect(isDemoDecoy("FR7630006000011234567890189")).toBe(false);
  });
});

describe("WhatsApp : signature Twilio", () => {
  const params = { Body: "à traiter", From: "whatsapp:+33612345678", To: "whatsapp:+14155238886" };
  it("stable, dépend de l'URL, des paramètres et du jeton", () => {
    const s = twilioSignature("jeton", "https://exemple.fr/api/whatsapp", params);
    expect(twilioSignature("jeton", "https://exemple.fr/api/whatsapp", { To: params.To, From: params.From, Body: params.Body })).toBe(s);
    expect(twilioSignature("jeton", "https://exemple.fr/api/whatsapp", { ...params, Body: "autre" })).not.toBe(s);
    expect(twilioSignature("autre", "https://exemple.fr/api/whatsapp", params)).not.toBe(s);
    expect(twilioSignature("jeton", "https://pirate.fr/api/whatsapp", params)).not.toBe(s);
  });
});
