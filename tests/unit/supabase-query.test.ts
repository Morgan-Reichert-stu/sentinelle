import { describe, expect, it, vi } from "vitest";
import { DatabaseError, must, one } from "@/lib/supabase/query";

describe("must", () => {
  it("renvoie data quand la base répond", () => {
    expect(must({ data: [1, 2], error: null })).toEqual([1, 2]);
    expect(must({ data: null, error: null })).toBeNull();
  });

  it("lance une erreur générique, sans le texte brut de la base", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const run = () => must({ data: null, error: { message: 'relation "secret_table" does not exist', code: "42P01" } }, "alertes");
    expect(run).toThrow(DatabaseError);
    try {
      run();
    } catch (e) {
      expect((e as DatabaseError).message).not.toContain("secret_table");
      expect((e as DatabaseError).message).toContain("alertes");
      expect((e as DatabaseError).code).toBe("42P01");
    }
    spy.mockRestore();
  });
});

describe("one", () => {
  it("rend l'objet d'une relation jointe", () => {
    expect(one({ name: "A" })).toEqual({ name: "A" });
    expect(one([{ name: "A" }, { name: "B" }])).toEqual({ name: "A" });
  });
  it("rend null si la relation est vide", () => {
    expect(one([])).toBeNull();
    expect(one(null)).toBeNull();
    expect(one(undefined)).toBeNull();
  });
});
