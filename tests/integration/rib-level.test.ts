import { describe, expect, it } from "vitest";
import { publishIbanChange } from "@/core/protection/rib-changes";
import { createAdminClient } from "@/lib/supabase/admin";

/** INTÉGRATION — un changement de RIB certifié exige le niveau 4 (base LOCALE, aucune écriture si refusé). */
describe("changement de RIB certifié : niveau de certification exigé", () => {
  it("une entreprise au niveau 2 ne peut pas diffuser un nouveau RIB à ses clients", async () => {
    const db = createAdminClient();
    const { data: org } = await db.from("organizations").select("id, certification_level").eq("slug", "nova-services").single();
    expect(org!.certification_level).toBeLessThan(4);
    const before = await db.from("certified_changes").select("id", { count: "exact", head: true }).eq("organization_id", org!.id);
    await expect(publishIbanChange({ organizationId: org!.id, userId: "00000000-0000-0000-0000-000000000000", iban: "FR7630006000011234567890189" })).rejects.toThrow(/niveau 4/);
    const after = await db.from("certified_changes").select("id", { count: "exact", head: true }).eq("organization_id", org!.id);
    expect(after.count).toBe(before.count);
    const { data: channels } = await db.from("org_channels").select("id").eq("organization_id", org!.id).eq("kind", "iban").eq("value", "FR7630006000011234567890189");
    expect(channels).toEqual([]);
  });
});
