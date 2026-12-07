import { describe, expect, it, vi } from "vitest";

// Le badge lit les fiches en base : hors sujet ici, on teste la logique d'origine.
vi.mock("@/core/network/registry", () => ({ partnerProfile: vi.fn() }));

const { callerHost, hostMatches } = await import("@/core/badge/badge");

const req = (headers: Record<string, string>) => new Request("http://localhost:3000/api/badge/x", { headers });

describe("hostMatches", () => {
  const domains = ["trr-transports.fr"];
  it("accepte le domaine certifié, www et les sous-domaines", () => {
    expect(hostMatches("trr-transports.fr", domains)).toBe(true);
    expect(hostMatches("www.trr-transports.fr", domains)).toBe(true);
    expect(hostMatches("boutique.trr-transports.fr", domains)).toBe(true);
    expect(hostMatches("TRR-Transports.fr:443", domains)).toBe(true);
  });
  it("refuse les sosies et les suffixes trompeurs", () => {
    expect(hostMatches("trr-transport.fr", domains)).toBe(false);
    expect(hostMatches("trr-transports.fr.evil.example", domains)).toBe(false);
    expect(hostMatches("faux-trr-transports.fr", domains)).toBe(false);
  });
});

describe("callerHost", () => {
  it("prend l'en-tête Origin envoyé par le navigateur", () => {
    expect(callerHost(req({ origin: "https://www.trr-transports.fr" }))).toBe("www.trr-transports.fr");
  });
  it("se replie sur le Referer", () => {
    expect(callerHost(req({ referer: "https://trr-transport.fr/contact" }))).toBe("trr-transport.fr");
  });
  it("renvoie null sans origine connue", () => {
    expect(callerHost(req({}))).toBeNull();
    expect(callerHost(req({ referer: "pas une adresse" }))).toBeNull();
  });
});
