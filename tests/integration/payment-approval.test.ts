import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Session } from "@/core/auth/session";
import { approvePayment } from "@/core/payments/approval";
import { DEMO_ORG_SLUG } from "@/core/pool/live";
import { createAdminClient } from "@/lib/supabase/admin";

/** INTÉGRATION — validation d'un virement par une deuxième personne (base LOCALE, nettoyée à la fin). */
const db = createAdminClient();
const payments: string[] = [];
const accounts: string[] = [];
const proposals: string[] = [];
let orgId: string;
let owner: Session;
let requester: string;
let oldAccount: { id: string; iban: string; counterparty_id: string };

async function newPayment(requestedBy: string, account = oldAccount, amount = 1200) {
  const { data, error } = await db
    .from("payments")
    .insert({ organization_id: orgId, counterparty_id: account.counterparty_id, bank_account_id: account.id, iban: account.iban, amount, status: "pending_approval", requested_by: requestedBy, label: "Test validation" })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  payments.push(data.id);
  return data.id;
}
const statusOf = async (id: string) => (await db.from("payments").select("status, approved_by").eq("id", id).single()).data!;

beforeAll(async () => {
  const { data: org } = await db.from("organizations").select("id, name, slug").eq("slug", DEMO_ORG_SLUG).single();
  orgId = org!.id;
  const { data: members } = await db.from("organization_members").select("id, user_id, full_name, email, role, approval_limit, manager_id").eq("organization_id", orgId).eq("is_active", true);
  const o = members!.find((m) => m.role === "owner")!;
  owner = { userId: o.user_id, email: o.email, member: { id: o.id, organizationId: orgId, fullName: o.full_name, email: o.email, role: o.role, approvalLimit: Number(o.approval_limit ?? 0), managerId: o.manager_id }, organization: org } as unknown as Session;
  requester = members!.find((m) => m.id !== o.id)!.id;
  const { data: acc } = await db.from("bank_accounts").select("id, iban, counterparty_id").eq("organization_id", orgId).eq("is_active", true).lt("created_at", new Date(Date.now() - 4 * 86_400_000).toISOString()).limit(1);
  if (acc?.length) oldAccount = acc[0];
  else {
    // Base fraîchement rechargée : aucun IBAN n'a plus de 72 h, on en crée un daté d'il y a 10 jours
    const { data: cp } = await db.from("counterparties").select("id").eq("organization_id", orgId).limit(1).single();
    const { data: made } = await db.from("bank_accounts").insert({ organization_id: orgId, counterparty_id: cp!.id, iban: "FR7630006000011234567890189", verification: "imported", source: "import", created_at: new Date(Date.now() - 10 * 86_400_000).toISOString() }).select("id, iban, counterparty_id").single();
    accounts.push(made!.id);
    oldAccount = made!;
  }
});

afterAll(async () => {
  if (proposals.length) await db.from("agent_proposals").delete().in("id", proposals);
  if (payments.length) {
    await db.from("audit_logs").delete().eq("organization_id", orgId).like("action", "payment.approv%").in("entity_id", payments);
    await db.from("payments").delete().in("id", payments);
  }
  if (accounts.length) await db.from("bank_accounts").delete().in("id", accounts);
});

describe("validation d'un virement", () => {
  it("une deuxième personne habilitée valide le virement d'un collègue", async () => {
    const id = await newPayment(requester);
    expect(await approvePayment(owner, id)).toEqual({ ok: "Virement validé par une deuxième personne." });
    expect(await statusOf(id)).toEqual({ status: "approved", approved_by: owner.member.id });
    expect((await approvePayment(owner, id)).error).toMatch(/n'attend pas de validation/);
  });

  it("personne ne valide son propre virement", async () => {
    const id = await newPayment(owner.member.id);
    expect((await approvePayment(owner, id)).error).toMatch(/autre personne/);
    expect((await statusOf(id)).status).toBe("pending_approval");
  });

  it("IBAN ajouté il y a moins de 72 h et non vérifié : refusé, puis accepté après un contre-appel confirmé", async () => {
    const { data: fresh } = await db.from("bank_accounts").insert({ organization_id: orgId, counterparty_id: oldAccount.counterparty_id, iban: "DE89370400440532013000", verification: "unverified", source: "manual", is_active: false }).select("id, iban, counterparty_id").single();
    accounts.push(fresh!.id);
    const id = await newPayment(requester, fresh!);
    expect((await approvePayment(owner, id)).error).toMatch(/moins de 72 h/);
    await db.from("bank_accounts").update({ verification: "callback_ok" }).eq("id", fresh!.id);
    expect((await approvePayment(owner, id)).ok).toBeDefined();
  });

  it("un blocage des agents empêche la validation tant qu'il n'est pas levé", async () => {
    const id = await newPayment(requester);
    const { data: p } = await db.from("agent_proposals").insert({ organization_id: orgId, action: "hold_payment", entity_type: "payments", entity_id: id, reason: "Test", binding_hash: `test-${id}` }).select("id").single();
    proposals.push(p!.id);
    expect((await approvePayment(owner, id)).error).toMatch(/blocage posé par Sentinelle/);
    await db.from("agent_proposals").update({ status: "rejected" }).eq("id", p!.id);
    expect((await approvePayment(owner, id)).ok).toBeDefined();
  });

  it("un virement d'une autre entreprise est introuvable", async () => {
    const id = await newPayment(requester);
    const other = { ...owner, organization: { ...owner.organization, id: "00000000-0000-0000-0000-000000000000" } } as Session;
    expect(await approvePayment(other, id)).toEqual({ error: "Virement introuvable." });
  });
});
