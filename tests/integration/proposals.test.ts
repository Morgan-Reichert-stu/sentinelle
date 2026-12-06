import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Session } from "@/core/auth/session";
import { DEMO_ORG_SLUG } from "@/core/pool/live";
import { activeHold, decideProposal, proposalsForAlert } from "@/core/pool/proposals";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * INTÉGRATION — décision d'une personne sur les propositions des agents (base LOCALE).
 * Tout ce que le test crée est supprimé à la fin.
 */
const db = createAdminClient();
const created: string[] = [];
const entities: string[] = [];
let orgId: string;
let alertId: string;
let sessions: Record<"owner" | "employee", Session>;

async function propose(action: string, entityType: string, expiresInMs = 3_600_000) {
  const entityId = randomUUID();
  const { data, error } = await db
    .from("agent_proposals")
    .insert({ organization_id: orgId, alert_id: alertId, action, entity_type: entityType, entity_id: entityId, reason: "Test", binding_hash: `test-${entityId}`, expires_at: new Date(Date.now() + expiresInMs).toISOString() })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  created.push(data.id);
  entities.push(entityId);
  return { id: data.id, entityId };
}

beforeAll(async () => {
  const { data: org } = await db.from("organizations").select("id, name, slug").eq("slug", DEMO_ORG_SLUG).single();
  orgId = org!.id;
  const { data: alert } = await db.from("alerts").select("id").eq("organization_id", orgId).limit(1).single();
  alertId = alert!.id;
  const { data: members } = await db.from("organization_members").select("id, user_id, full_name, email, role, approval_limit, manager_id").eq("organization_id", orgId).eq("is_active", true);
  const session = (role: string): Session => {
    const m = members!.find((x) => x.role === role)!;
    return {
      userId: m.user_id,
      email: m.email,
      member: { id: m.id, organizationId: orgId, fullName: m.full_name, email: m.email, role: m.role, approvalLimit: Number(m.approval_limit ?? 0), managerId: m.manager_id },
      organization: org,
    } as unknown as Session;
  };
  sessions = { owner: session("owner"), employee: session("employee") };
});

afterAll(async () => {
  if (created.length) await db.from("agent_proposals").delete().in("id", created);
  if (entities.length) await db.from("audit_logs").delete().eq("organization_id", orgId).like("action", "agent_proposal.%").in("entity_id", entities);
});

describe("propositions des agents : décision d'une personne", () => {
  it("un blocage proposé est en vigueur tout de suite, avant toute décision", async () => {
    const p = await propose("hold_payment", "payments");
    expect((await activeHold(orgId, "payments", p.entityId))?.id).toBe(p.id);
  });

  it("sans réponse avant l'échéance, le blocage est MAINTENU et reste décidable", async () => {
    const p = await propose("hold_payment", "payments", -60_000);
    const view = (await proposalsForAlert(orgId, alertId)).find((x) => x.id === p.id)!;
    expect(view.status).toBe("expired");
    expect(view.open).toBe(true);
    expect(await activeHold(orgId, "payments", p.entityId)).not.toBeNull();
    expect(await decideProposal(sessions.owner, p.id, "approve")).toEqual({ ok: "Blocage confirmé." });
    expect(await activeHold(orgId, "payments", p.entityId)).not.toBeNull();
  });

  it("seule une personne habilitée lève un blocage ; une fois levé, plus rien ne bloque", async () => {
    const p = await propose("hold_bank_account", "bank_accounts");
    expect(await decideProposal(sessions.employee, p.id, "refuse")).toEqual({ error: "Votre rôle ne permet pas cette décision." });
    expect(await activeHold(orgId, "bank_accounts", p.entityId)).not.toBeNull();
    expect(await decideProposal(sessions.owner, p.id, "refuse")).toEqual({ ok: "Blocage levé." });
    expect(await activeHold(orgId, "bank_accounts", p.entityId)).toBeNull();
  });

  it("une seule décision par proposition", async () => {
    const p = await propose("call_back", "contacts");
    expect(await decideProposal(sessions.employee, p.id, "approve")).toEqual({ ok: "Proposition retenue." });
    expect(await decideProposal(sessions.owner, p.id, "refuse")).toEqual({ error: "Une décision a déjà été prise." });
  });

  it("une proposition expirée qui n'est pas un blocage ne se décide plus", async () => {
    const p = await propose("call_back", "contacts", -60_000);
    expect(await decideProposal(sessions.owner, p.id, "approve")).toEqual({ error: "Cette proposition a expiré." });
  });

  it("une proposition d'une autre entreprise est introuvable", async () => {
    const p = await propose("hold_payment", "payments");
    const other = { ...sessions.owner, organization: { ...sessions.owner.organization, id: randomUUID() } } as Session;
    expect(await decideProposal(other, p.id, "refuse")).toEqual({ error: "Proposition introuvable." });
  });

  it("chaque décision est tracée dans le journal d'audit", async () => {
    const p = await propose("hold_payment", "payments");
    await decideProposal(sessions.owner, p.id, "refuse");
    const { data } = await db.from("audit_logs").select("action").eq("organization_id", orgId).eq("entity_id", p.entityId);
    expect(data?.map((d) => d.action)).toEqual(["agent_proposal.hold_released"]);
    await db.from("audit_logs").delete().eq("organization_id", orgId).eq("entity_id", p.entityId);
  });
});
