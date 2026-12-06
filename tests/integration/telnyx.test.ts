/**
 * INTÉGRATION — opérateur Telnyx SIMULÉ : clé de signature générée pour le test, appels à l'API
 * Telnyx interceptés (aucun message ni appel réel). Base locale + `pnpm seed`.
 */
import { generateKeyPairSync, sign } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
process.env.TELEPHONY_PROVIDER = "telnyx";
process.env.TELNYX_API_KEY = "KEYtest";
process.env.TELNYX_PUBLIC_KEY = publicKey.export({ format: "der", type: "spki" }).subarray(12).toString("base64");
process.env.TELNYX_FROM = "+33100000000";
process.env.TELNYX_TEXML_APP_ID = "app123";
process.env.PUBLIC_APP_URL = "https://sentinelle.test";
process.env.ANTHROPIC_API_KEY = "";

const sent: { url: string; body: Record<string, unknown>; auth: string }[] = [];
const realFetch = globalThis.fetch;
vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith("https://api.telnyx.com/")) {
    sent.push({ url, body: JSON.parse(String(init?.body)), auth: String((init?.headers as Record<string, string>).authorization) });
    return new Response(JSON.stringify({ data: { id: "x" } }), { status: 200 });
  }
  if (url.startsWith("https://api.twilio.com/")) throw new Error("Twilio ne doit pas être appelé");
  return realFetch(input, init);
});

const { NextRequest } = await import("next/server");
const { createAdminClient } = await import("@/lib/supabase/admin");
const { verifyTelnyx } = await import("@/core/telephony/provider");
const { notifyAlertOutOfBand } = await import("@/core/notify/out-of-band");
const { callForAlert } = await import("@/core/voice/calls");
const messages = await import("@/app/api/telnyx/messages/route");
const voiceIn = await import("@/app/api/voice/incoming/route");
const voiceAlert = await import("@/app/api/voice/alert/route");

const db = createAdminClient();
let org = "";
let hugo = "";
const invs: string[] = [];
const stamp = () => String(Math.floor(Date.now() / 1000));
const signed = (raw: string, ts = stamp()) => ({ "telnyx-timestamp": ts, "telnyx-signature-ed25519": sign(null, Buffer.from(`${ts}|${raw}`), privateKey).toString("base64") });
const post = (path: string, raw: string, type: string, headers: Record<string, string> = signed(raw)) => new NextRequest(`http://localhost:3001${path}`, { method: "POST", body: raw, headers: { "content-type": type, ...headers } });
const inbound = (from: string, text: string, id: string, extra: Record<string, unknown> = {}) => JSON.stringify({ data: { event_type: "message.received", payload: { id, direction: "inbound", type: "SMS", from: { phone_number: from }, text, ...extra } } });

beforeAll(async () => {
  org = (await db.from("organizations").select("id").eq("slug", "nova-services").single()).data!.id;
  hugo = (await db.from("organization_members").select("id").eq("organization_id", org).eq("full_name", "Hugo Fontaine").single()).data!.id;
});
beforeEach(() => { sent.length = 0; });
afterAll(async () => {
  await db.from("alerts").delete().in("investigation_id", invs);
  await db.from("investigations").delete().in("id", invs);
  await db.from("assistant_messages").delete().like("body", "%[test-telnyx]%");
  vi.unstubAllGlobals();
});

describe("signature Telnyx", () => {
  it("valide seulement le corps exact, avec un horodatage récent", () => {
    const h = signed("abc");
    expect(verifyTelnyx(h["telnyx-signature-ed25519"], h["telnyx-timestamp"], "abc")).toBe(true);
    expect(verifyTelnyx(h["telnyx-signature-ed25519"], h["telnyx-timestamp"], "abd")).toBe(false);
    expect(verifyTelnyx(null, h["telnyx-timestamp"], "abc")).toBe(false);
    const old = signed("abc", String(Math.floor(Date.now() / 1000) - 3600));
    expect(verifyTelnyx(old["telnyx-signature-ed25519"], old["telnyx-timestamp"], "abc")).toBe(false);
  });
});

describe("messages par Telnyx", () => {
  it("alerte : SMS envoyé par l'API Telnyx, sans donnée sensible", async () => {
    const r = await notifyAlertOutOfBand(org, org, "critical", [hugo]);
    expect(r.sent).toBe(1);
    expect(sent[0].url).toBe("https://api.telnyx.com/v2/messages");
    expect(sent[0].auth).toBe("Bearer KEYtest");
    expect(sent[0].body).toMatchObject({ from: "+33100000000", to: "+33639981207" });
    expect(String(sent[0].body.text)).not.toMatch(/https?:|\d{6,}/);
  });
  it("message reçu : signature exigée ; membre reconnu → réponse par le même canal, une seule fois", async () => {
    const raw = inbound("+33199001202", "des alertes ? [test-telnyx]", "msg-1");
    expect((await messages.POST(post("/api/telnyx/messages", raw, "application/json", { "telnyx-timestamp": stamp(), "telnyx-signature-ed25519": "AAAA" }))).status).toBe(403);
    expect(sent).toHaveLength(0);
    expect((await messages.POST(post("/api/telnyx/messages", raw, "application/json"))).status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe("https://api.telnyx.com/v2/messages");
    expect(sent[0].body.to).toBe("+33199001202");
    expect(String(sent[0].body.text)).toContain("alerte(s) ouverte(s)");
    await messages.POST(post("/api/telnyx/messages", raw, "application/json"));
    expect(sent).toHaveLength(1);
  });
  it("WhatsApp : lu dans body.text.body, réponse par l'API WhatsApp ; numéro inconnu : aucune donnée", async () => {
    const wa = JSON.stringify({ data: { event_type: "message.received", payload: { id: "msg-2", direction: "inbound", type: "WHATSAPP", body: { from: "33199001202", text: { body: "notre score ? [test-telnyx]" } } } } });
    await messages.POST(post("/api/telnyx/messages", wa, "application/json"));
    expect(sent[0].url).toBe("https://api.telnyx.com/v2/messages/whatsapp");
    expect(JSON.stringify(sent[0].body.whatsapp_message)).toContain("Score de résilience");
    sent.length = 0;
    await messages.POST(post("/api/telnyx/messages", inbound("+33700000000", "des alertes ?", "msg-3"), "application/json"));
    expect(String(sent[0].body.text)).toContain("n'est relié à aucun compte");
  });
});

describe("appels par Telnyx (TeXML)", () => {
  it("alerte critique : appel demandé à Telnyx, qui vient chercher le scénario ; route signée", async () => {
    const { data: inv } = await db.from("investigations").insert({ organization_id: org, entity_type: "honeypot", entity_id: org, status: "completed", risk_score: 90, risk_level: "critical", ai_model: "test", pressure: 0, novelty: 0, stakes: 0 }).select("id").single();
    invs.push(inv!.id);
    const { data: a } = await db.from("alerts").insert({ organization_id: org, investigation_id: inv!.id, entity_type: "honeypot", entity_id: org, level: "critical", title: "Test Telnyx", status: "open" }).select("id").single();
    expect((await callForAlert(org, a!.id, "critical", [hugo])).calls).toBe(1);
    expect(sent[0].url).toBe("https://api.telnyx.com/v2/texml/calls/app123");
    expect(sent[0].body).toMatchObject({ To: "+33639981207", From: "+33100000000", MachineDetection: "Enable" });
    const answerUrl = new URL(String(sent[0].body.Url));
    expect(answerUrl.origin + answerUrl.pathname).toBe("https://sentinelle.test/api/voice/alert");
    const path = `/api/voice/alert${answerUrl.search}`;
    expect((await voiceAlert.POST(post(path, "CallSid=abc", "application/x-www-form-urlencoded", { "telnyx-timestamp": stamp(), "telnyx-signature-ed25519": "AAAA" }))).status).toBe(403);
    const xml = await (await voiceAlert.POST(post(path, "CallSid=abc", "application/x-www-form-urlencoded"))).text();
    expect(xml).toContain("Appuyez sur 1");
    expect(xml).not.toContain("Test Telnyx");
  });
  it("appel entrant : membre reconnu par son numéro, accueil sans son nom", async () => {
    const raw = new URLSearchParams({ From: "+33199001202", CallSid: "abc" }).toString();
    const xml = await (await voiceIn.POST(post("/api/voice/incoming", raw, "application/x-www-form-urlencoded"))).text();
    expect(xml).toContain("<Gather");
    expect(xml).not.toContain("Julien");
  });
});
