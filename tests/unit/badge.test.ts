import { afterEach, describe, expect, it, vi } from "vitest";

// Le badge lit les fiches en base : hors sujet ici, on teste la logique d'origine.
vi.mock("@/core/network/registry", () => ({ partnerProfile: vi.fn() }));

const { callerHost, fromSentinelleDemoPage, hostMatches } = await import("@/core/badge/badge");

const req = (headers: Record<string, string>) => new Request("http://localhost:3000/api/badge/x", { headers });

afterEach(() => {
  vi.unstubAllEnvs();
});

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
    expect(callerHost(req({ origin: "https://www.trr-transports.fr" }), null)).toBe("www.trr-transports.fr");
  });
  it("se replie sur le Referer", () => {
    expect(callerHost(req({ referer: "https://trr-transport.fr/contact" }), null)).toBe("trr-transport.fr");
  });
  it("renvoie null sans origine connue", () => {
    expect(callerHost(req({}), null)).toBeNull();
    expect(callerHost(req({ referer: "pas une adresse" }), null)).toBeNull();
  });
  it("ignore l'hôte simulé hors démo", () => {
    vi.stubEnv("DEMO_MODE", "false");
    const r = req({ origin: "http://localhost:3000", referer: "http://localhost:3000/demo/site/vrai", host: "localhost:3000" });
    expect(callerHost(r, "trr-transports.fr")).toBe("localhost");
  });
  it("accepte l'hôte simulé en démo, seulement depuis le site simulé de Sentinelle", () => {
    vi.stubEnv("DEMO_MODE", "true");
    const ok = req({ origin: "http://localhost:3000", referer: "http://localhost:3000/demo/site/vrai", host: "localhost:3000" });
    expect(callerHost(ok, "trr-transports.fr")).toBe("trr-transports.fr");
    const elsewhere = req({ origin: "http://localhost:3000", referer: "http://localhost:3000/a-traiter", host: "localhost:3000" });
    expect(callerHost(elsewhere, "trr-transports.fr")).toBe("localhost");
    const foreign = req({ origin: "https://evil.example", referer: "https://evil.example/demo/site/vrai", host: "localhost:3000" });
    expect(callerHost(foreign, "trr-transports.fr")).toBe("evil.example");
  });
});

describe("fromSentinelleDemoPage", () => {
  it("toujours non hors démo ou sans Referer", () => {
    vi.stubEnv("DEMO_MODE", "false");
    expect(fromSentinelleDemoPage("http://localhost:3000/demo/site/x", "localhost:3000")).toBe(false);
    vi.stubEnv("DEMO_MODE", "true");
    expect(fromSentinelleDemoPage(null, "localhost:3000")).toBe(false);
  });
  it("oui seulement pour une page de Sentinelle sous le chemin attendu", () => {
    vi.stubEnv("DEMO_MODE", "true");
    expect(fromSentinelleDemoPage("http://localhost:3000/demo/site/x", "localhost:3000")).toBe(true);
    expect(fromSentinelleDemoPage("http://localhost:3000/reseau/badge", "localhost:3000")).toBe(false);
    expect(fromSentinelleDemoPage("http://localhost:3000/reseau/badge", "localhost:3000", ["/reseau/badge"])).toBe(true);
    expect(fromSentinelleDemoPage("https://evil.example/demo/site/x", "localhost:3000")).toBe(false);
  });
});
