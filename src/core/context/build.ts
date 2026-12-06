import "server-only";
import { lookupCompanyRecord } from "@/core/directory/directory";
import { legalStatus } from "@/core/lookups/legal-notices";
import { checkVat } from "@/core/lookups/vat";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { composeChunks, type Chunk, type ContextFacts } from "./compose";

/**
 * CONTEXTE CLIENT — collecte. Rassemble les faits d'UNE entreprise (toujours filtrés par
 * organization_id) et des registres officiels, puis enregistre les fiches (rejouable).
 * Le contenu des mails n'est jamais lu ici.
 */
const DAY = 86_400_000;
const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
/** Une API publique lente ou en panne ne bloque jamais la construction du contexte. */
const soft = <T,>(p: Promise<T>) => p.catch(() => null);

export async function collectFacts(organizationId: string, now = new Date()): Promise<ContextFacts> {
  const db = createAdminClient();
  const since90 = new Date(now.getTime() - 90 * DAY).toISOString();
  const since365 = new Date(now.getTime() - 365 * DAY).toISOString();
  const in30 = new Date(now.getTime() + 30 * DAY).toISOString();

  const { data: o, error } = await db.from("organizations").select("*").eq("id", organizationId).single();
  if (error || !o) throw new Error("Entreprise introuvable");

  const [cps, pays90, pays365, inv90, own, members, absences, asCustomer, asSupplier, alerts90, attackTypes, lookalikes, trainings, directory] = await Promise.all([
    db.from("counterparties").select("id, name, kind, trust_status").eq("organization_id", organizationId),
    db.from("payments").select("amount, iban, status").eq("organization_id", organizationId).gte("created_at", since90),
    db.from("payments").select("amount, counterparty_id").eq("organization_id", organizationId).gte("created_at", since365).not("counterparty_id", "is", null),
    db.from("invoices").select("direction, source, status, due_date").eq("organization_id", organizationId).gte("created_at", since90),
    db.from("bank_accounts").select("iban, verification").eq("organization_id", organizationId).is("counterparty_id", null).eq("is_active", true),
    db.from("organization_members").select("id, full_name, role, approval_limit, is_active").eq("organization_id", organizationId),
    db.from("calendar_events").select("member_id, kind, starts_at, ends_at").eq("organization_id", organizationId).in("kind", ["absence", "travel"]).lte("starts_at", in30).gte("ends_at", now.toISOString()).order("starts_at").limit(10),
    db.from("org_relationships").select("supplier_org_id").eq("customer_org_id", organizationId).eq("status", "active"),
    db.from("org_relationships").select("id").eq("supplier_org_id", organizationId).eq("status", "active"),
    db.from("alerts").select("status, category, attack_type_id").eq("organization_id", organizationId).gte("created_at", since90),
    db.from("attack_types").select("id, name_fr"),
    db.from("domain_watch").select("id").eq("organization_id", organizationId).in("status", ["open", "reported"]),
    db.from("training_completions").select("member_id, completed_at").eq("organization_id", organizationId),
    o.siren ? db.from("directory_companies").select("naf_code, size_category, employees_band, city").eq("siren", o.siren).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  const [registry, legal, vat] = await Promise.all([
    o.siren ? soft(lookupCompanyRecord(o.siren)) : null,
    o.siren ? soft(legalStatus(o.siren)) : null,
    o.siren ? soft(checkVat(o.siren)) : null,
  ]);

  const memberRows = members.data ?? [];
  const active = memberRows.filter((m) => m.is_active);
  const nameOf = new Map(memberRows.map((m) => [m.id, m.full_name]));
  const roles: Record<string, number> = {};
  for (const m of active) roles[m.role] = (roles[m.role] ?? 0) + 1;

  const cpRows = cps.data ?? [];
  const cpName = new Map(cpRows.map((c) => [c.id, c.name]));
  const bySupplier = new Map<string, number[]>();
  for (const p of pays365.data ?? []) {
    const list = bySupplier.get(p.counterparty_id!) ?? [];
    list.push(Number(p.amount));
    bySupplier.set(p.counterparty_id!, list);
  }
  const topSuppliers = [...bySupplier.entries()]
    .map(([id, xs]) => ({ name: cpName.get(id) ?? "Tiers", payments: xs.length, total: xs.reduce((a, b) => a + b, 0), median: median(xs) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const p90 = (pays90.data ?? []).map((p) => ({ amount: Number(p.amount), iban: p.iban ?? "", status: p.status }));
  const linkedSupplierOrgs = (asCustomer.data ?? []).map((r) => r.supplier_org_id);
  const { data: certified } = linkedSupplierOrgs.length ? await db.from("organizations").select("id").in("id", linkedSupplierOrgs).gte("certification_level", 3) : { data: [] };

  const alertRows = alerts90.data ?? [];
  const byCategory: Record<string, number> = {};
  const byAttack = new Map<string, number>();
  for (const a of alertRows) {
    if (a.category) byCategory[a.category] = (byCategory[a.category] ?? 0) + 1;
    if (a.attack_type_id) byAttack.set(a.attack_type_id, (byAttack.get(a.attack_type_id) ?? 0) + 1);
  }
  const attackName = new Map((attackTypes.data ?? []).map((t) => [t.id, t.name_fr]));
  const trainingRows = trainings.data ?? [];

  return {
    now,
    org: {
      name: o.name, siren: o.siren, vat: o.vat_number, address: o.address, country: o.country, website: o.website,
      emailDomains: o.email_domains ?? [], certificationLevel: o.certification_level ?? 1, registryVerified: !!o.registry_verified,
      representativeVerified: !!o.representative_verified, description: o.description, paymentTerms: o.payment_terms,
      securityPolicy: o.security_policy, alertThreshold: o.alert_threshold ?? 40, kind: o.kind ?? "company",
    },
    registry: registry ? { legalForm: registry.legalForm, activity: registry.activity, createdOn: registry.createdOn, source: registry.source } : null,
    directory: directory.data ? { nafCode: directory.data.naf_code, sizeCategory: directory.data.size_category, employeesBand: directory.data.employees_band, city: directory.data.city } : null,
    legal: legal ? { severity: legal.severity, summary: legal.summary, simulated: legal.simulated } : null,
    vat: vat ? { status: vat.status } : null,
    counterparties: {
      suppliers: cpRows.filter((c) => c.kind === "supplier").length,
      customers: cpRows.filter((c) => c.kind === "customer").length,
      trusted: cpRows.filter((c) => c.trust_status === "trusted").length,
      suspicious: cpRows.filter((c) => c.trust_status === "watch" || c.trust_status === "blocked").length,
    },
    topSuppliers,
    payments: {
      count90: p90.length,
      total90: p90.reduce((a, p) => a + p.amount, 0),
      median90: median(p90.map((p) => p.amount)),
      max90: p90.reduce((a, p) => Math.max(a, p.amount), 0),
      foreignIban90: p90.filter((p) => p.iban && !p.iban.replace(/\s/g, "").toUpperCase().startsWith("FR")).length,
      pending: p90.filter((p) => ["pending", "pending_approval", "draft"].includes(p.status)).length,
    },
    invoices: {
      received90: (inv90.data ?? []).filter((i) => i.direction === "purchase").length,
      issued90: (inv90.data ?? []).filter((i) => i.direction === "sale").length,
      einvoice90: (inv90.data ?? []).filter((i) => i.source === "einvoice").length,
      overdueIssued: (inv90.data ?? []).filter((i) => i.direction === "sale" && i.status !== "paid" && i.due_date && new Date(i.due_date) < now).length,
    },
    ownAccounts: {
      count: (own.data ?? []).length,
      verified: (own.data ?? []).filter((b) => b.verification === "callback_ok" || b.verification === "partner_confirmed").length,
      countries: [...new Set((own.data ?? []).map((b) => b.iban.slice(0, 2).toUpperCase()))],
    },
    team: {
      active: active.length,
      roles,
      approvers: active.filter((m) => ["owner", "admin", "manager", "accountant"].includes(m.role) && (m.role === "owner" || Number(m.approval_limit) > 0)).map((m) => ({ name: m.full_name, role: m.role, limit: Number(m.approval_limit) })),
      absences30: (absences.data ?? []).map((a) => ({ name: nameOf.get(a.member_id ?? "") ?? "Un membre", kind: a.kind, from: a.starts_at, to: a.ends_at })),
    },
    network: { suppliersLinked: linkedSupplierOrgs.length, customersLinked: (asSupplier.data ?? []).length, certifiedSuppliers: (certified ?? []).length },
    security: {
      alerts90: alertRows.length,
      open: alertRows.filter((a) => a.status === "open").length,
      fraud90: alertRows.filter((a) => a.status === "fraud").length,
      byCategory,
      attackTypes: [...byAttack.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, count]) => ({ id, name: attackName.get(id) ?? id, count })),
      lookalikes: (lookalikes.data ?? []).length,
      trainedMembers: new Set(trainingRows.map((t) => t.member_id)).size,
      trainings90: trainingRows.filter((t) => t.completed_at >= since90).length,
    },
    retentionDays: env.EMAIL_BODY_RETENTION_DAYS,
  };
}

/** Reconstruit les fiches d'une entreprise : met à jour, ajoute, retire celles qui n'ont plus lieu d'être. */
export async function refreshClientContext(organizationId: string, now = new Date()): Promise<{ chunks: number; chunkList: Chunk[] }> {
  const db = createAdminClient();
  const chunks = composeChunks(await collectFacts(organizationId, now));
  const refreshedAt = now.toISOString();
  const { error } = await db.from("org_context_chunks").upsert(
    chunks.map((c) => ({ organization_id: organizationId, dimension: c.dimension, key: c.key, title: c.title, body: c.body, facts: c.facts as never, source: c.source, content_trust: "curated", refreshed_at: refreshedAt })),
    { onConflict: "organization_id,key" },
  );
  if (error) throw new Error(`Contexte client non enregistré : ${error.message}`);
  await db.from("org_context_chunks").delete().eq("organization_id", organizationId).lt("refreshed_at", refreshedAt);
  return { chunks: chunks.length, chunkList: chunks };
}

/** Âge du contexte d'une entreprise (null = jamais construit). */
export async function contextAge(organizationId: string) {
  const { data } = await createAdminClient().from("org_context_chunks").select("refreshed_at").eq("organization_id", organizationId).order("refreshed_at", { ascending: false }).limit(1).maybeSingle();
  return data ? Date.now() - new Date(data.refreshed_at).getTime() : null;
}

/** Toutes les entreprises (tâche planifiée quotidienne). */
export async function refreshAllClientContexts() {
  const { data } = await createAdminClient().from("organizations").select("id");
  let done = 0, failed = 0;
  for (const o of data ?? []) {
    try {
      await refreshClientContext(o.id);
      done++;
    } catch (e) {
      failed++;
      console.error("[contexte] échec pour une entreprise :", (e as Error).message);
    }
  }
  return { organizations: done, failed };
}
