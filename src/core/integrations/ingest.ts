import "server-only";
import { audit } from "@/core/audit/log";
import { publishEvent } from "@/core/events/bus";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { isValidIban, normalizeIban } from "@/lib/iban";
import type { CounterpartyRef, PivotRecord } from "./pivot";

/**
 * INGESTION : un enregistrement pivot entre dans Sentinelle.
 *  1. rapprochement avec ce qu'on connaît déjà (pas de doublons) ;
 *  2. écriture, cloisonnée à l'entreprise ;
 *  3. mémorisation de l'identifiant externe ;
 *  4. publication d'un événement -> l'IA analyse, comme pour une saisie interne.
 * Idempotent : rejouer le même enregistrement ne crée rien de plus.
 */
export type IngestResult = {
  status: "created" | "duplicate" | "ignored";
  entity?: { type: string; id: string };
  counterparty?: { id: string; name: string; matchedBy: MatchedBy };
  analysis?: "queued";
  reason?: string;
};

type MatchedBy = "external_id" | "siren" | "vat" | "iban" | "domain" | "name" | "created";

export async function ingest(organizationId: string, provider: string, record: PivotRecord): Promise<IngestResult> {
  const db = createAdminClient();
  await db.from("integrations").upsert(
    { organization_id: organizationId, provider, status: "active", last_sync_at: new Date().toISOString() },
    { onConflict: "organization_id,provider" },
  );

  // Idempotence : déjà reçu ?
  if (record.externalId) {
    const { data } = await db
      .from("external_refs")
      .select("entity_id")
      .eq("organization_id", organizationId)
      .eq("provider", provider)
      .eq("entity_type", record.kind)
      .eq("external_id", record.externalId)
      .maybeSingle();
    if (data) return { status: "duplicate", entity: { type: record.kind, id: data.entity_id } };
  }

  if (record.kind === "bank_account") return ingestBankAccount(organizationId, provider, record);
  if (record.kind === "payment") return ingestPayment(organizationId, provider, record);
  return ingestEmail(organizationId, provider, record);
}

// -----------------------------------------------------------------------------
// Rapprochement d'un tiers : SIREN > TVA > IBAN > domaine > nom (sinon création)
// -----------------------------------------------------------------------------
export async function resolveCounterparty(organizationId: string, provider: string, ref: CounterpartyRef, iban?: string) {
  const db = createAdminClient();
  const found = async (id: string, matchedBy: MatchedBy) => {
    const { data } = await db.from("counterparties").select("id, name").eq("id", id).single();
    if (ref.externalId) await rememberRef(organizationId, provider, "counterparty", id, ref.externalId);
    return { id, name: data?.name ?? ref.name, matchedBy };
  };

  if (ref.externalId) {
    const { data } = await db.from("external_refs").select("entity_id").eq("organization_id", organizationId).eq("provider", provider).eq("entity_type", "counterparty").eq("external_id", ref.externalId).maybeSingle();
    if (data) return found(data.entity_id, "external_id");
  }
  const by = async (col: "siren" | "vat_number", v?: string) =>
    v ? (await db.from("counterparties").select("id").eq("organization_id", organizationId).eq(col, v).limit(1).maybeSingle()).data : null;
  const s = await by("siren", ref.siren);
  if (s) return found(s.id, "siren");
  const v = await by("vat_number", ref.vat);
  if (v) return found(v.id, "vat");
  if (iban) {
    const { data } = await db.from("bank_accounts").select("counterparty_id").eq("organization_id", organizationId).eq("iban", normalizeIban(iban)).limit(1).maybeSingle();
    if (data) return found(data.counterparty_id, "iban");
  }
  if (ref.domain) {
    const { data } = await db.from("counterparties").select("id").eq("organization_id", organizationId).contains("email_domains", [ref.domain.toLowerCase()]).limit(1).maybeSingle();
    if (data) return found(data.id, "domain");
  }
  const { data: byName } = await db.from("counterparties").select("id").eq("organization_id", organizationId).ilike("name", ref.name).limit(1).maybeSingle();
  if (byName) return found(byName.id, "name");

  const { data: created } = await db
    .from("counterparties")
    .insert({
      organization_id: organizationId,
      name: ref.name,
      kind: ref.kind ?? "supplier",
      siren: ref.siren ?? null,
      vat_number: ref.vat ?? null,
      country: ref.country ?? "FR",
      email_domains: ref.domain ? [ref.domain.toLowerCase()] : [],
      trust_status: "unknown",
    })
    .select("id, name")
    .single();
  if (!created) throw new Error("Création du tiers impossible");
  if (ref.externalId) await rememberRef(organizationId, provider, "counterparty", created.id, ref.externalId);
  return { id: created.id, name: created.name, matchedBy: "created" as const };
}

async function rememberRef(organizationId: string, provider: string, entityType: string, entityId: string, externalId: string) {
  await createAdminClient()
    .from("external_refs")
    .upsert({ organization_id: organizationId, provider, entity_type: entityType, entity_id: entityId, external_id: externalId }, { onConflict: "organization_id,provider,entity_type,external_id", ignoreDuplicates: true });
}

// -----------------------------------------------------------------------------
async function ingestBankAccount(organizationId: string, provider: string, r: Extract<PivotRecord, { kind: "bank_account" }>): Promise<IngestResult> {
  const iban = normalizeIban(r.iban);
  if (!isValidIban(iban)) return { status: "ignored", reason: "IBAN invalide (clé de contrôle)" };
  const cp = await resolveCounterparty(organizationId, provider, r.counterparty);
  const db = createAdminClient();

  const { data: existing } = await db.from("bank_accounts").select("id").eq("counterparty_id", cp.id).eq("iban", iban).maybeSingle();
  if (existing) {
    if (r.externalId) await rememberRef(organizationId, provider, "bank_account", existing.id, r.externalId);
    return { status: "duplicate", entity: { type: "bank_account", id: existing.id }, counterparty: cp };
  }

  // L'outil source déclare un CHANGEMENT : le nouvel IBAN devient actif, l'ancien est conservé (historique).
  const { data: previous } = await db.from("bank_accounts").select("iban").eq("counterparty_id", cp.id).eq("is_active", true).maybeSingle();
  await db.from("bank_accounts").update({ is_active: false }).eq("counterparty_id", cp.id).eq("is_active", true);
  const { data: account } = await db
    .from("bank_accounts")
    .insert({
      organization_id: organizationId,
      counterparty_id: cp.id,
      iban,
      bic: r.bic ?? null,
      bank_name: r.bankName ?? null,
      holder_name: r.holder ?? null,
      verification: "unverified",
      source: provider === "api" ? "api" : "connector",
    })
    .select("id")
    .single();
  if (!account) throw new Error("Enregistrement de l'IBAN impossible");
  if (r.externalId) await rememberRef(organizationId, provider, "bank_account", account.id, r.externalId);

  await audit({ organizationId, actorKind: "system", action: "integration.bank_account_received", entityType: "bank_account", entityId: account.id, metadata: { provider, matched_by: cp.matchedBy } });
  await publishEvent({
    type: "bank_account.added",
    organizationId,
    sourceModule: "api",
    entityType: "bank_account",
    entityId: account.id,
    payload: { counterpartyId: cp.id, bankAccountId: account.id, previousIban: previous?.iban ?? null },
  });
  return { status: "created", entity: { type: "bank_account", id: account.id }, counterparty: cp, analysis: "queued" };
}

async function ingestPayment(organizationId: string, provider: string, r: Extract<PivotRecord, { kind: "payment" }>): Promise<IngestResult> {
  const iban = normalizeIban(r.iban);
  if (!isValidIban(iban)) return { status: "ignored", reason: "IBAN invalide (clé de contrôle)" };
  const cp = await resolveCounterparty(organizationId, provider, r.counterparty, iban);
  const db = createAdminClient();
  const { data: account } = await db.from("bank_accounts").select("id").eq("counterparty_id", cp.id).eq("iban", iban).maybeSingle();
  const { data: payment } = await db
    .from("payments")
    .insert({ organization_id: organizationId, counterparty_id: cp.id, bank_account_id: account?.id ?? null, iban, amount: r.amount, label: r.label ?? null, status: "pending_approval" })
    .select("id")
    .single();
  if (!payment) throw new Error("Enregistrement du paiement impossible");
  if (r.externalId) await rememberRef(organizationId, provider, "payment", payment.id, r.externalId);
  await publishEvent({ type: "payment.created", organizationId, sourceModule: "api", entityType: "payment", entityId: payment.id, payload: { paymentId: payment.id } });
  return { status: "created", entity: { type: "payment", id: payment.id }, counterparty: cp, analysis: "queued" };
}

async function ingestEmail(organizationId: string, provider: string, r: Extract<PivotRecord, { kind: "email" }>): Promise<IngestResult> {
  const db = createAdminClient();
  const { data: email } = await db
    .from("emails")
    .insert({
      organization_id: organizationId,
      from_name: r.fromName ?? null,
      from_address: r.fromAddress.toLowerCase(),
      reply_to: r.replyTo ?? null,
      to_addresses: r.to ?? [],
      subject: r.subject,
      body_text: r.body,
      headers: (r.headers ?? {}) as NonNullable<Json>,
      received_at: r.receivedAt ?? new Date().toISOString(),
    })
    .select("id")
    .single();
  if (!email) throw new Error("Enregistrement du mail impossible");
  if (r.externalId) await rememberRef(organizationId, provider, "email", email.id, r.externalId);
  await publishEvent({ type: "mail.received", organizationId, sourceModule: "api", entityType: "email", entityId: email.id, payload: { emailId: email.id } });
  return { status: "created", entity: { type: "email", id: email.id }, analysis: "queued" };
}
