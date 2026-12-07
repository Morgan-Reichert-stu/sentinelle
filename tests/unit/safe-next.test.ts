import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

describe("safeNext (redirection après connexion)", () => {
  it("garde un chemin interne", () => {
    expect(safeNext("/a-traiter")).toBe("/a-traiter");
    expect(safeNext("/partenaires?id=42#contacts")).toBe("/partenaires?id=42#contacts");
  });

  it("renvoie « / » sans valeur", () => {
    expect(safeNext(null)).toBe("/");
    expect(safeNext(undefined)).toBe("/");
    expect(safeNext("")).toBe("/");
    expect(safeNext("/" + "a".repeat(3000))).toBe("/");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/%5Cevil.example",
    "/%5cevil.example",
    "/\tevil",
    "/%09/evil.example",
    "/\n/evil.example",
    "javascript:alert(1)",
    "evil.example",
  ])("refuse la redirection ouverte %j", (value) => {
    expect(safeNext(value)).toBe("/");
  });

  it("normalise les « .. » sans sortir du site", () => {
    expect(safeNext("/a/../b")).toBe("/b");
    expect(safeNext("/../../etc")).toBe("/etc");
  });
});
