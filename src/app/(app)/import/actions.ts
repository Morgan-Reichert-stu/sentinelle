"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { newToken } from "@/core/network/identity";
import { partnerNetworkStatus } from "@/core/network/partner-status";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * IMPORT DU FEC (fichier des écritures comptables).
 * Le fichier est lu dans le NAVIGATEUR : seuls les fournisseurs (comptes 401)
 * et leurs règlements (date + montant) arrivent ici. Rien d'autre.
 */

const PROVIDER = "fec";
const LABEL = "FEC · Règlement";
const CHUNK = 200;

const supplierSchema = z.object({
  auxNum: z.string().trim().max(40).optional(),
  name: z.string().trim().min(1).max(200),
  invoices: z.number().int().min(0).max(100_000),
  /** [date AAAA-MM-JJ, montant positif en euros] */
  payments: z.array(z.tuple([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.number().positive().max(1_000_000_000)])).max(500),
});
const importSchema = z.object({ suppliers: z.array(supplierSchema).min(1).max(2000) });
export type FecSupplierInput = z.infer<typeof supplierSchema>;

export type SupplierNetwork =
  | { state: "member"; level: number; orgName: string; slug: string | null }
  | { state: "invited"; email: string }
  | { state: "none" };

export type ImportedSupplier = {
  counterpartyId: string;
  name: string;
  matchedBy: "external_id" | "name" | "created";
  payments: number;
  paid: number;
  network: SupplierNetwork;
  email: string | null;
};

export type ImportResult =
  | { ok: true; found: number; created: number; matched: number; payments: number; paid: number; suppliers: ImportedSupplier[] }
  | { ok: false; error: string };

const LEGAL_FORMS = new Set(["sas", "sasu", "sarl", "sa", "eurl", "sci", "snc", "scop", "scp", "selarl", "selas", "sel", "ste", "societe", "ets", "etablissements"]);

/** Nom comparable : sans accents, sans casse, sans forme juridique. */
function normalizeName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " et ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !LEGAL_FORMS.has(w))
    .join(" ");
}

const SMALL_WORDS = new Set(["de", "du", "des", "et", "la", "le", "les", "d", "l", "en", "a", "au", "aux"]);
/** « TRANSPORTS DU NORD SAS » -> « Transports du Nord SAS » (les FEC sont souvent en majuscules). */
function prettyName(raw: string) {
  const name = raw.replace(/\s+/g, " ").trim().slice(0, 200);
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .split(" ")
    .map((w, i) => {
      if (LEGAL_FORMS.has(w.normalize("NFD").replace(/[̀-ͯ]/g, ""))) return w.toUpperCase();
      if (i > 0 && SMALL_WORDS.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

function chunks<T>(list: T[], size = CHUNK) {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function importFec(input: { suppliers: FecSupplierInput[] }): Promise<ImportResult> {
  const session = await requirePermission("finance.write");
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Données du fichier non reconnues. Vérifiez qu'il s'agit bien d'un FEC." };
  const orgId = session.organization.id;
  const db = createAdminClient(); // contourne la RLS : TOUJOURS filtrer par organization_id
  const suppliers = parsed.data.suppliers;

  // 1. Tiers existants et références FEC déjà connues
  const { data: cps } = await db.from("counterparties").select("id, name, siren").eq("organization_id", orgId);
  const cpById = new Map((cps ?? []).map((c) => [c.id, c]));
  const cpByName = new Map<string, string>();
  for (const c of cps ?? []) {
    const key = normalizeName(c.name);
    if (key && !cpByName.has(key)) cpByName.set(key, c.id);
  }
  const auxNums = [...new Set(suppliers.map((s) => s.auxNum).filter((a): a is string => !!a))];
  const refByAux = new Map<string, string>();
  for (const part of chunks(auxNums)) {
    const { data } = await db
      .from("external_refs")
      .select("entity_id, external_id")
      .eq("organization_id", orgId)
      .eq("provider", PROVIDER)
      .eq("entity_type", "counterparty")
      .in("external_id", part);
    for (const r of data ?? []) if (cpById.has(r.entity_id)) refByAux.set(r.external_id, r.entity_id);
  }

  // 2. Rapprochement : référence FEC > nom normalisé > création
  const resolved: { s: FecSupplierInput; id: string | null; matchedBy: ImportedSupplier["matchedBy"]; key: string }[] = suppliers.map((s) => {
    const key = normalizeName(s.name) || s.name.toLowerCase();
    const byRef = s.auxNum ? refByAux.get(s.auxNum) : undefined;
    if (byRef) return { s, id: byRef, matchedBy: "external_id", key };
    const byName = cpByName.get(key);
    if (byName) return { s, id: byName, matchedBy: "name", key };
    return { s, id: null, matchedBy: "created", key };
  });

  const toCreate = new Map<string, string>(); // nom normalisé -> nom affiché
  for (const r of resolved) if (!r.id && !toCreate.has(r.key)) toCreate.set(r.key, prettyName(r.s.name));
  const createdIds = new Map<string, string>();
  for (const part of chunks([...toCreate.entries()], 500)) {
    const { data, error } = await db
      .from("counterparties")
      .insert(part.map(([, name]) => ({ organization_id: orgId, name, kind: "supplier" as const, country: "FR" })))
      .select("id, name");
    if (error) return { ok: false, error: "Création des fournisseurs impossible. Réessayez dans un instant." };
    for (const c of data ?? []) {
      createdIds.set(normalizeName(c.name) || c.name.toLowerCase(), c.id);
      cpById.set(c.id, { id: c.id, name: c.name, siren: null });
    }
  }
  for (const r of resolved) if (!r.id) r.id = createdIds.get(r.key) ?? null;

  // 3. Références FEC (CompAuxNum) pour reconnaître le fournisseur au prochain import
  const refs = resolved
    .filter((r) => r.id && r.s.auxNum)
    .map((r) => ({ organization_id: orgId, provider: PROVIDER, entity_type: "counterparty", entity_id: r.id!, external_id: r.s.auxNum! }));
  for (const part of chunks(refs, 500)) {
    await db.from("external_refs").upsert(part, { onConflict: "organization_id,provider,entity_type,external_id" });
  }

  // 4. Règlements : on remplace ceux d'un import FEC précédent (idempotent)
  const ids = [...new Set(resolved.map((r) => r.id).filter((id): id is string => !!id))];
  for (const part of chunks(ids)) {
    const { error } = await db.from("bank_transactions").delete().eq("organization_id", orgId).like("label", "FEC · %").in("counterparty_id", part);
    if (error) return { ok: false, error: "Remplacement de l'import précédent impossible. Réessayez dans un instant." };
  }
  const rows = resolved.flatMap((r) =>
    r.id ? r.s.payments.map(([date, amount]) => ({ organization_id: orgId, booking_date: date, amount: -round2(amount), label: LABEL, counterparty_id: r.id })) : [],
  );
  for (const part of chunks(rows, 1000)) {
    const { error } = await db.from("bank_transactions").insert(part);
    if (error) return { ok: false, error: "Enregistrement des règlements impossible. Réessayez dans un instant." };
  }

  // 5. Synthèse par tiers (deux comptes auxiliaires peuvent désigner le même fournisseur)
  const byCp = new Map<string, ImportedSupplier>();
  for (const r of resolved) {
    if (!r.id) continue;
    const paid = r.s.payments.reduce((t, [, a]) => t + a, 0);
    const prev = byCp.get(r.id);
    if (prev) {
      prev.payments += r.s.payments.length;
      prev.paid = round2(prev.paid + paid);
      continue;
    }
    byCp.set(r.id, {
      counterpartyId: r.id,
      name: cpById.get(r.id)?.name ?? prettyName(r.s.name),
      matchedBy: r.matchedBy,
      payments: r.s.payments.length,
      paid: round2(paid),
      network: { state: "none" },
      email: null,
    });
  }
  const list = [...byCp.values()];
  await attachNetworkStatus(orgId, list, cpById);

  const created = list.filter((s) => s.matchedBy === "created").length;
  const result = {
    ok: true as const,
    found: list.length,
    created,
    matched: list.length - created,
    payments: rows.length,
    paid: round2(rows.reduce((t, r) => t - r.amount, 0)),
    suppliers: list.sort((a, b) => b.paid - a.paid),
  };

  await audit({
    organizationId: orgId,
    actorUserId: session.userId,
    action: "import.fec",
    metadata: { suppliers: result.found, created: result.created, matched: result.matched, payments: result.payments },
  });
  revalidatePath("/partenaires");
  revalidatePath("/");
  return result;
}

/**
 * Statut réseau : relation existante ou invitation en cours (partnerNetworkStatus),
 * sinon entreprise certifiée retrouvée par SIREN ou par nom normalisé.
 * Pré-remplit l'adresse d'invitation avec un contact connu.
 */
async function attachNetworkStatus(orgId: string, list: ImportedSupplier[], cpById: Map<string, { id: string; name: string; siren: string | null }>) {
  if (!list.length) return;
  const db = createAdminClient();
  const [{ status }, { data: orgs }] = await Promise.all([
    partnerNetworkStatus(orgId),
    // Champs publics uniquement des entreprises certifiées
    db.from("organizations").select("id, name, siren, certification_level, slug").gte("certification_level", 1).neq("id", orgId).limit(5000),
  ]);
  const orgBySiren = new Map((orgs ?? []).filter((o) => o.siren).map((o) => [o.siren!, o]));
  const orgByName = new Map((orgs ?? []).map((o) => [normalizeName(o.name), o]));

  const emails = new Map<string, string>();
  for (const part of chunks(list.map((s) => s.counterpartyId))) {
    const { data } = await db.from("contacts").select("counterparty_id, email").eq("organization_id", orgId).not("email", "is", null).in("counterparty_id", part);
    for (const c of data ?? []) if (c.counterparty_id && c.email && !emails.has(c.counterparty_id)) emails.set(c.counterparty_id, c.email);
  }

  for (const s of list) {
    s.email = emails.get(s.counterpartyId) ?? null;
    const st = status.get(s.counterpartyId);
    if (st?.state === "member") {
      s.network = { state: "member", level: st.level, orgName: st.orgName, slug: st.slug };
      continue;
    }
    const cp = cpById.get(s.counterpartyId);
    const org = (cp?.siren && orgBySiren.get(cp.siren)) || orgByName.get(normalizeName(s.name));
    if (org) s.network = { state: "member", level: org.certification_level, orgName: org.name, slug: org.slug };
    else if (st?.state === "invited") s.network = { state: "invited", email: st.email };
  }
}

// =============================================================================
// Invitation groupée des fournisseurs non certifiés
// =============================================================================
const inviteSchema = z.object({
  invites: z
    .array(z.object({ counterpartyId: z.uuid(), email: z.email("Adresse email invalide") }))
    .min(1, "Sélectionnez au moins un fournisseur.")
    .max(200, "200 invitations au maximum à la fois."),
});

export type InviteResult =
  | { ok: true; sent: { counterpartyId: string; name: string; email: string; link: string }[]; skipped: { name: string; reason: string }[] }
  | { ok: false; error: string };

export async function inviteSuppliers(input: { invites: { counterpartyId: string; email: string }[] }): Promise<InviteResult> {
  const session = await requirePermission("network.invite");
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const orgId = session.organization.id;
  const supabase = await createClient(); // RLS : uniquement nos tiers

  const ids = [...new Set(parsed.data.invites.map((i) => i.counterpartyId))];
  const { data: cps } = await supabase.from("counterparties").select("id, name, siren").eq("organization_id", orgId).in("id", ids);
  const { data: pending } = await supabase
    .from("network_invitations")
    .select("counterparty_id")
    .eq("inviter_org_id", orgId)
    .in("counterparty_id", ids)
    .in("status", ["sent", "opened"]);
  const pendingIds = new Set((pending ?? []).map((p) => p.counterparty_id));
  const cpById = new Map((cps ?? []).map((c) => [c.id, c]));

  const sent: { counterpartyId: string; name: string; email: string; link: string }[] = [];
  const skipped: { name: string; reason: string }[] = [];
  const rows = [];
  const seen = new Set<string>();
  for (const inv of parsed.data.invites) {
    const cp = cpById.get(inv.counterpartyId);
    if (!cp || seen.has(cp.id)) continue;
    seen.add(cp.id);
    if (pendingIds.has(cp.id)) {
      skipped.push({ name: cp.name, reason: "Invitation déjà en cours" });
      continue;
    }
    const { token, hash } = newToken();
    rows.push({ inviter_org_id: orgId, invited_by: session.member.id, counterparty_id: cp.id, company_name: cp.name, email: inv.email, siren: cp.siren, token_hash: hash });
    sent.push({ counterpartyId: cp.id, name: cp.name, email: inv.email, link: `/rejoindre/${token}` });
  }
  if (rows.length) {
    const { error } = await supabase.from("network_invitations").insert(rows);
    if (error) return { ok: false, error: "Les invitations n'ont pas pu être créées. Réessayez dans un instant." };
    await audit({ organizationId: orgId, actorUserId: session.userId, action: "network.invitations_bulk_sent", metadata: { count: rows.length, source: "fec" } });
  }
  // Envoi des mails d'invitation ; les liens restent affichés (à transmettre autrement si un mail ne part pas)
  const { sendInvitationMail } = await import("@/core/network/invitation-mail");
  const tokens = new Map(sent.map((x) => [x.counterpartyId, x.link.split("/").pop()!]));
  await Promise.all(sent.map((x) => sendInvitationMail({ to: x.email, inviterName: session.organization.name, companyName: x.name, token: tokens.get(x.counterpartyId)! })));
  revalidatePath("/partenaires");
  revalidatePath("/reseau");
  return { ok: true, sent, skipped };
}
