import { afterAll, describe, expect, it } from "vitest";
import { DEMO_ORG_SLUG } from "@/core/pool/live";
import { eraseOldEmailBodies, ERASED } from "@/core/retention/emails";
import { createAdminClient } from "@/lib/supabase/admin";

/** INTÉGRATION — règle de conservation des mails (base LOCALE, nettoyée à la fin). */
const db = createAdminClient();
const emails: string[] = [];
const alerts: string[] = [];
const investigations: string[] = [];

afterAll(async () => {
  if (alerts.length) await db.from("alerts").delete().in("id", alerts);
  if (investigations.length) await db.from("investigations").delete().in("id", investigations);
  if (emails.length) await db.from("emails").delete().in("id", emails);
});

describe("conservation des mails", () => {
  it("efface le texte des vieux mails, garde ceux d'une alerte ouverte et les mails récents", async () => {
    const { data: org } = await db.from("organizations").select("id").eq("slug", DEMO_ORG_SLUG).single();
    const mail = async (daysAgo: number) => {
      const { data, error } = await db
        .from("emails")
        .insert({ organization_id: org!.id, direction: "inbound", from_address: "test@exemple.fr", to_addresses: ["a@nova-services.fr"], subject: "Test conservation", body_text: "Texte confidentiel", headers: {}, received_at: new Date(Date.now() - daysAgo * 86_400_000).toISOString() })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      emails.push(data.id);
      return data.id;
    };
    const [old, oldWithAlert, recent] = [await mail(4000), await mail(4001), await mail(1)];
    const { data: inv, error: invError } = await db.from("investigations").insert({ organization_id: org!.id, entity_type: "email", entity_id: oldWithAlert, status: "completed" }).select("id").single();
    if (invError) throw new Error(invError.message);
    investigations.push(inv.id);
    const { data: alert, error } = await db.from("alerts").insert({ organization_id: org!.id, investigation_id: inv.id, entity_type: "email", entity_id: oldWithAlert, level: "high", title: "Test conservation", status: "open" }).select("id").single();
    if (error) throw new Error(error.message);
    alerts.push(alert.id);

    // Délai de 3 999 jours : seuls les mails de ce test sont assez vieux, les données de démo ne bougent pas
    const result = await eraseOldEmailBodies(3999);
    expect(result).toMatchObject({ erased: 1, kept: 1, disabled: false });
    const { data: rows } = await db.from("emails").select("id, body_text, body_erased_at, subject").in("id", [old, oldWithAlert, recent]);
    const row = (id: string) => rows!.find((r) => r.id === id)!;
    expect(row(old).body_text).toBe(ERASED(3999));
    expect(row(old).body_erased_at).not.toBeNull();
    expect(row(old).subject).toBe("Test conservation");
    expect(row(oldWithAlert).body_text).toBe("Texte confidentiel");
    expect(row(recent).body_text).toBe("Texte confidentiel");
    expect(await eraseOldEmailBodies(0)).toEqual({ erased: 0, kept: 0, disabled: true });
  });
});
