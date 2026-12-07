import { describe, expect, expectTypeOf, it } from "vitest";
import { done, fail, type ActionResult } from "@/lib/action-state";

describe("ActionResult", () => {
  it("fail et done produisent la forme attendue par les formulaires", () => {
    expect(fail("Adresse invalide.")).toEqual({ error: "Adresse invalide." });
    expect(done("Enregistré.")).toEqual({ ok: "Enregistré." });
  });
  it("accepte des champs en plus", () => {
    const r: ActionResult<{ link?: string }> = { ok: "Invitation créée.", link: "/rejoindre/x" };
    expectTypeOf(r).toMatchTypeOf<{ error?: string; ok?: string; link?: string } | undefined>();
  });
});
