import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { processEvent } from "@/ai/orchestrator/orchestrator";
import { answerQuestion } from "@/core/assistant/answer";
import { decoyIban } from "@/core/honeypots/iban";
import { recordLinkHit } from "@/core/honeypots/hits";
import { DEMO_ORG_SLUG } from "@/core/pool/live";
import { createAdminClient } from "@/lib/supabase/admin";

/** INTÉGRATION — pièges et assistant sur la base LOCALE (pnpm seed). Tout est supprimé à la fin. */
const db = createAdminClient();
let org = "";
let member = { id: "", full_name: "" };
const traps: string[] = [];
const emails: string[] = [];
const events: string[] = [];

beforeAll(async () => {
  const { data } = await db.from("organizations").select("id").eq("slug", DEMO_ORG_SLUG).single();
  org = data!.id;
  const { data: m } = await db.from("organization_members").select("id, full_name").eq("organization_id", org).eq("role", "admin").limit(1).single();
  member = m!;
});

afterAll(async () => {
  const { data: invs } = await db.from("investigations").select("id").in("entity_id", [...emails, ...traps]);
  const ids = (invs ?? []).map((i) => i.id);
  if (ids.length) {
    await db.from("alerts").delete().in("investigation_id", ids);
    await db.from("investigations").delete().in("id", ids);
  }
  if (events.length) await db.from("events").delete().in("id", events);
  if (emails.length) await db.from("emails").delete().in("id", emails);
  if (traps.length) await db.from("honeypots").delete().in("id", traps);
  await db.from("assistant_messages").delete().eq("member_id", member.id).like("body", "%[test-assistant]%");
});

async function trap(kind: "email" | "link" | "iban", value: string) {
  const { data, error } = await db.from("honeypots").insert({ organization_id: org, kind, value, label: "Test automatique", simulated: kind === "iban" }).select("id").single();
  if (error) throw new Error(error.message);
  traps.push(data.id);
  return data.id;
}

async function mailTo(to: string, body: string) {
  const { data: e } = await db.from("emails").insert({ organization_id: org, to_addresses: [to], from_name: "Test", from_address: "relance@fournisseur-inconnu-test.com", subject: "Facture", body_text: body, headers: { spf: "pass", dkim: "pass", dmarc: "pass" } }).select("id").single();
  emails.push(e!.id);
  const { data: ev } = await db.from("events").insert({ organization_id: org, type: "mail.received", source_module: "mail", entity_type: "email", entity_id: e!.id, payload: { emailId: e!.id } }).select("id").single();
  events.push(ev!.id);
  await processEvent(ev!.id);
  return e!.id;
}

describe("pièges (bout en bout)", () => {
  it("mail sur une adresse piège : alerte + déclenchement tracé", async () => {
    const id = await trap("email", `piege-test-${Date.now()}@nova-services.fr`);
    const { data: t } = await db.from("honeypots").select("value").eq("id", id).single();
    const emailId = await mailTo(t!.value, "Bonjour, merci de régler la facture ci-jointe.");
    const { data: alert } = await db.from("alerts").select("id, level").eq("entity_id", emailId).single();
    expect(alert).toBeTruthy();
    const { data: hits } = await db.from("honeypot_hits").select("source, alert_id").eq("honeypot_id", id);
    expect(hits).toEqual([{ source: "email", alert_id: alert!.id }]);
    const { data: after } = await db.from("honeypots").select("hits").eq("id", id).single();
    expect(after!.hits).toBe(1);
  }, 60_000);

  it("IBAN leurre cité dans un mail : fuite détectée", async () => {
    const iban = decoyIban();
    const id = await trap("iban", iban);
    const emailId = await mailTo("julien.moreau@nova-services.fr", `Merci de payer sur notre compte.\nIBAN : ${iban.replace(/(.{4})/g, "$1 ").trim()}\nCordialement`);
    const { data: steps } = await db.from("investigation_steps").select("tool, label").eq("tool", "check_honeypots").in("investigation_id", (await db.from("investigations").select("id").eq("entity_id", emailId)).data!.map((i) => i.id));
    expect(steps!.some((s) => s.label.includes("IBAN leurre"))).toBe(true);
    const { count } = await db.from("honeypot_hits").select("id", { count: "exact", head: true }).eq("honeypot_id", id);
    expect(count).toBe(1);
  }, 60_000);

  it("lien piège : une alerte, puis les ouvertures suivantes sont seulement comptées ; faux jeton ignoré", async () => {
    const token = `testtoken${Date.now()}abcdef`;
    const id = await trap("link", token);
    expect(await recordLinkHit(token, { ip: "203.0.113.7", userAgent: "Test", referer: null })).toBe(true);
    expect(await recordLinkHit(token, { ip: "203.0.113.7", userAgent: "Test", referer: null })).toBe(true);
    expect(await recordLinkHit("inexistant-jeton-xyz-123", { ip: "203.0.113.7", userAgent: null, referer: null })).toBe(false);
    const { data: hits } = await db.from("honeypot_hits").select("alert_id, details").eq("honeypot_id", id).order("occurred_at");
    expect(hits!.length).toBe(2);
    expect(hits!.filter((h) => h.alert_id).length).toBe(1);
    expect(JSON.stringify(hits)).not.toContain("203.0.113.7");
    const { data: alert } = await db.from("alerts").select("entity_type, level").eq("id", hits![0].alert_id!).single();
    expect(alert).toEqual({ entity_type: "honeypot", level: "high" });
  });
});

describe("assistant (base locale)", () => {
  const asker = () => ({ organizationId: org, memberId: member.id, fullName: member.full_name, role: "admin" });
  it("à traiter : console avec titres, WhatsApp sans lien ni titre", async () => {
    const c = await answerQuestion(asker(), "Qu'est-ce qui m'attend ? [test-assistant]", "console");
    expect(c.intent).toBe("todo");
    expect(c.links[0]?.href).toBe("/a-traiter");
    const w = await answerQuestion(asker(), "des alertes ? [test-assistant]", "whatsapp");
    expect(w.links).toEqual([]);
    expect(w.text).not.toMatch(/https?:|\/a-traiter/);
    expect(w.text).toContain("menu « À traiter »");
  });
  it("vérification d'un identifiant inconnu : jamais « fiable »", async () => {
    const a = await answerQuestion(asker(), "contact@inconnu-test-xyz.fr [test-assistant]", "whatsapp");
    expect(a.intent).toBe("check");
    expect(a.text).not.toContain("✅");
  });
  it("question libre : réponse tirée du contexte de l'entreprise", async () => {
    const a = await answerQuestion(asker(), "nos fournisseurs habituels [test-assistant]", "console");
    expect(a.intent).toBe("context");
    expect(a.text).toContain("Fournisseurs habituels");
  });
  it("historique enregistré pour la personne", async () => {
    const { count } = await db.from("assistant_messages").select("id", { count: "exact", head: true }).eq("member_id", member.id).like("body", "%[test-assistant]%");
    expect(count).toBeGreaterThanOrEqual(3);
  });
});
