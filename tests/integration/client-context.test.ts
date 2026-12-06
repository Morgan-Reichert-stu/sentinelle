import { beforeAll, describe, expect, it } from "vitest";
import { refreshClientContext } from "@/core/context/build";
import { searchClientContext } from "@/core/context/search";
import { DEMO_ORG_SLUG } from "@/core/pool/live";
import { createAdminClient } from "@/lib/supabase/admin";

/** INTÉGRATION — contexte client sur la base LOCALE (données de démo). */
const db = createAdminClient();
let nova = "";
let other = "";

beforeAll(async () => {
  const { data } = await db.from("organizations").select("id, slug").in("slug", [DEMO_ORG_SLUG, "transports-rapides-du-rhone"]);
  nova = data!.find((o) => o.slug === DEMO_ORG_SLUG)!.id;
  other = data!.find((o) => o.slug !== DEMO_ORG_SLUG)?.id ?? "";
  expect(other, "Base locale sans données de démo : lancez pnpm seed").not.toBe("");
});

describe("contexte client (base locale)", () => {
  it("construit les fiches, rejouable sans doublon", async () => {
    const first = await refreshClientContext(nova);
    const second = await refreshClientContext(nova);
    expect(second.chunks).toBe(first.chunks);
    const { count } = await db.from("org_context_chunks").select("id", { count: "exact", head: true }).eq("organization_id", nova);
    expect(count).toBe(first.chunks);
  });
  it("recherche avec ou sans accents, une fiche pertinente en tête", async () => {
    expect((await searchClientContext(nova, "procedure collective"))[0]?.key).toBe("juridique.annonces");
    expect((await searchClientContext(nova, "facture électronique"))[0]?.key).toBe("conformite.facture_electronique");
    expect(await searchClientContext(nova, "zzzzqx")).toEqual([]);
  });
  it("les fiches d'une entreprise ne remontent jamais chez une autre", async () => {
    await refreshClientContext(other);
    const hits = await searchClientContext(other, "Nova Services");
    const { data } = await db.from("org_context_chunks").select("id").eq("organization_id", nova);
    const novaIds = new Set((data ?? []).map((r) => r.id));
    expect(hits.every((h) => !novaIds.has(h.id))).toBe(true);
  });
});
