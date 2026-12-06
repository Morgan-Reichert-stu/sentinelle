/**
 * INTÉGRATION — appels vocaux, Twilio SIMULÉ : faux identifiants, requêtes signées comme Twilio,
 * appels sortants interceptés (aucun appel réel). Base locale + `pnpm seed`. Tout est supprimé à la fin.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

process.env.TELEPHONY_PROVIDER = "twilio";
process.env.TWILIO_ACCOUNT_SID = "ACtest";
process.env.TWILIO_AUTH_TOKEN = "jeton-de-test";
process.env.TWILIO_VOICE_FROM = "+33100000000";
process.env.PUBLIC_APP_URL = "https://sentinelle.test";

const placed: URLSearchParams[] = [];
const realFetch = globalThis.fetch;
vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith("https://api.twilio.com/")) {
    placed.push(new URLSearchParams(String(init?.body)));
    return new Response(JSON.stringify({ sid: `CA${placed.length}${Date.now()}` }), { status: 201 });
  }
  return realFetch(input, init);
});

const { NextRequest } = await import("next/server");
const { createAdminClient } = await import("@/lib/supabase/admin");
const { callForAlert, onCallStatus, acknowledgeCall } = await import("@/core/voice/calls");
const { twilioSignature } = await import("@/core/assistant/whatsapp");
const incoming = await import("@/app/api/voice/incoming/route");
const answer = await import("@/app/api/voice/answer/route");

const db = createAdminClient();
let org = "";
const ids: Record<string, string> = {};
const invs: string[] = [];

async function newAlert(level: "critical" | "high") {
  const { data: inv } = await db.from("investigations").insert({ organization_id: org, entity_type: "honeypot", entity_id: org, status: "completed", risk_score: 90, risk_level: level, ai_model: "test", pressure: 0, novelty: 0, stakes: 0 }).select("id").single();
  invs.push(inv!.id);
  const { data: a } = await db.from("alerts").insert({ organization_id: org, investigation_id: inv!.id, entity_type: "honeypot", entity_id: org, level, title: "Test appel vocal [test-voix]", status: "open" }).select("id").single();
  return a!.id;
}

function twilioPost(path: string, params: Record<string, string>, sign = true) {
  const url = `https://sentinelle.test${path}`;
  return new NextRequest(`http://localhost:3001${path}`, {
    method: "POST",
    body: new URLSearchParams(params),
    headers: { "content-type": "application/x-www-form-urlencoded", "x-twilio-signature": sign ? twilioSignature("jeton-de-test", url, params) : "faux" },
  });
}

beforeAll(async () => {
  const { data } = await db.from("organizations").select("id").eq("slug", "nova-services").single();
  org = data!.id;
  const { data: ms } = await db.from("organization_members").select("id, full_name, manager_id").eq("organization_id", org);
  for (const m of ms!) ids[m.full_name] = m.id;
  ids.hugoManager = ms!.find((m) => m.full_name === "Hugo Fontaine")!.manager_id!;
});

afterAll(async () => {
  await db.from("alerts").delete().in("investigation_id", invs);
  await db.from("investigations").delete().in("id", invs);
  await db.from("assistant_messages").delete().eq("channel", "phone");
  vi.unstubAllGlobals();
});

describe("appel d'alerte critique", () => {
  it("risque élevé : pas d'appel ; critique : appel au destinataire, message sans donnée sensible", async () => {
    expect((await callForAlert(org, await newAlert("high"), "high", [ids["Hugo Fontaine"]])).calls).toBe(0);
    const n = placed.length;
    const alertId = await newAlert("critical");
    expect((await callForAlert(org, alertId, "critical", [ids["Hugo Fontaine"]])).calls).toBe(1);
    const p = placed[n];
    expect(p.get("To")).toBe("+33639981207");
    expect(p.get("From")).toBe("+33100000000");
    expect(p.get("MachineDetection")).toBe("Enable");
    expect(p.get("Twiml")).toContain("Appuyez sur 1");
    expect(p.get("Twiml")).not.toContain("Test appel vocal");
    const { data: rows } = await db.from("alert_calls").select("status, depth, call_sid").eq("alert_id", alertId);
    expect(rows).toHaveLength(1);
    expect(rows![0].call_sid).toMatch(/^CA/);
  });

  it("sans réponse : le responsable est appelé, une seule fois", async () => {
    const alertId = await newAlert("critical");
    await callForAlert(org, alertId, "critical", [ids["Hugo Fontaine"]]);
    const { data: first } = await db.from("alert_calls").select("id").eq("alert_id", alertId).single();
    await onCallStatus(first!.id, "ringing", null);
    await onCallStatus(first!.id, "no-answer", null);
    await onCallStatus(first!.id, "no-answer", null); // rappel de statut en double
    const { data: rows } = await db.from("alert_calls").select("member_id, depth").eq("alert_id", alertId).order("depth");
    expect(rows).toEqual([{ member_id: ids["Hugo Fontaine"], depth: 0 }, { member_id: ids.hugoManager, depth: 1 }]);
    // le responsable ne répond pas non plus : on ne remonte pas plus haut
    await onCallStatus((await db.from("alert_calls").select("id").eq("alert_id", alertId).eq("depth", 1).single()).data!.id, "no-answer", null);
    expect((await db.from("alert_calls").select("id").eq("alert_id", alertId)).data).toHaveLength(2);
  });

  it("confirmé (touche 1) : pas d'appel au responsable ; alerte déjà traitée : personne n'est dérangé", async () => {
    const a1 = await newAlert("critical");
    await callForAlert(org, a1, "critical", [ids["Hugo Fontaine"]]);
    const { data: c1 } = await db.from("alert_calls").select("id").eq("alert_id", a1).single();
    expect(await acknowledgeCall(c1!.id)).toBe(true);
    await onCallStatus(c1!.id, "completed", "human");
    expect((await db.from("alert_calls").select("id").eq("alert_id", a1)).data).toHaveLength(1);

    const a2 = await newAlert("critical");
    await callForAlert(org, a2, "critical", [ids["Hugo Fontaine"]]);
    await db.from("alerts").update({ status: "legit" }).eq("id", a2);
    const { data: c2 } = await db.from("alert_calls").select("id").eq("alert_id", a2).single();
    await onCallStatus(c2!.id, "no-answer", null);
    expect((await db.from("alert_calls").select("id").eq("alert_id", a2)).data).toHaveLength(1);
  });
});

describe("assistant au téléphone", () => {
  const julien = "+33199001202";
  it("signature Twilio obligatoire", async () => {
    expect((await incoming.POST(twilioPost("/api/voice/incoming", { From: julien }, false))).status).toBe(403);
  });
  it("numéro inconnu : raccroche sans rien dire de l'entreprise", async () => {
    const xml = await (await incoming.POST(twilioPost("/api/voice/incoming", { From: "+33700000000" }))).text();
    expect(xml).toContain("n'est relié à aucun compte");
    expect(xml).toContain("<Hangup/>");
  });
  it("membre connu : accueil sans prononcer son nom, puis réponses", async () => {
    const hello = await (await incoming.POST(twilioPost("/api/voice/incoming", { From: julien }))).text();
    expect(hello).toContain("<Gather");
    expect(hello).not.toContain("Julien");
    const todo = await (await answer.POST(twilioPost("/api/voice/answer?turn=1", { From: julien, Digits: "1" }))).text();
    expect(todo).toContain("alerte(s) ouverte(s)");
    expect(todo).not.toContain("[test-voix]"); // aucun titre d'alerte au téléphone
    expect(todo).toContain("turn=2");
  });
  it("question sur l'entreprise : refusée au téléphone (numéro d'appelant imitable)", async () => {
    const xml = await (await answer.POST(twilioPost("/api/voice/answer?turn=2", { From: julien, SpeechResult: "quels sont nos fournisseurs habituels" }))).text();
    expect(xml).toContain("je ne donne aucune information sur votre entreprise");
  });
  it("fraude en cours : marche à suivre lue en entier ; dernier tour : au revoir", async () => {
    const xml = await (await answer.POST(twilioPost("/api/voice/answer?turn=5", { From: julien, Digits: "2" }))).text();
    expect(xml).toContain("rappel des fonds");
    expect(xml).not.toContain("<Gather");
  });
});
