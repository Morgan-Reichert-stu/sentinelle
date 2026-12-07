"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { consumeApproval } from "@/core/auth/approvals";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { scanLookalikes } from "@/core/protection/lookalike";
import { applyIbanChange, publishIbanChange } from "@/core/protection/rib-changes";
import { detectKind } from "@/core/protection/threats";
import { broadcastFraudForCounterparty } from "@/core/network/collective-alert";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isLimited } from "@/core/security/rate-limit";
import { safeNext } from "@/lib/safe-next";
import { sanctionGuard } from "@/core/staff/sanctions";
import { featureGuard } from "@/core/staff/features";

/** Signalement à la base de menaces : refusé si l'entreprise a le réseau restreint ou si l'équipe a coupé la fonction. */
async function threatReportRefusal(orgId: string): Promise<string | null> {
  return (await sanctionGuard(orgId, "network")) ?? (await featureGuard("threat_reports"));
}

export type ActionState = { error?: string; ok?: string } | undefined;

// =============================================================================
// Domaines sosies
// =============================================================================
export async function scanDomains(_state?: ActionState, _form?: FormData): Promise<ActionState> {
  const session = await requirePermission("network.manage");
  const r = await scanLookalikes(session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "protection.lookalike_scan", metadata: r });
  revalidatePath("/", "layout");
  return { ok: `${r.checked} variantes de vos domaines vérifiées · ${r.found} nouveau(x) domaine(s) sosie(s).` };
}

const watchSchema = z.object({ id: z.uuid(), action: z.enum(["report", "dismiss", "warn"]), returnTo: z.string().startsWith("/").optional() });

/** Signaler (base de menaces), prévenir ses clients, ou ignorer un domaine sosie. */
export async function handleLookalike(form: FormData) {
  const session = await requirePermission("network.manage");
  const { id, action, returnTo } = watchSchema.parse(Object.fromEntries(form));
  if (action === "report") {
    const refused = await threatReportRefusal(session.organization.id);
    if (refused) throw new Error(refused);
  }
  const db = createAdminClient();
  const { data: hit } = await db.from("domain_watch").select("*").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!hit) throw new Error("Domaine introuvable.");

  if (action === "warn") {
    const { data: rels } = await db.from("org_relationships").select("customer_org_id, supplier_org_id").or(`supplier_org_id.eq.${session.organization.id},customer_org_id.eq.${session.organization.id}`).eq("status", "active");
    const partners = [...new Set((rels ?? []).map((r) => (r.supplier_org_id === session.organization.id ? r.customer_org_id : r.supplier_org_id)))];
    for (const p of partners) {
      await db.from("org_notifications").insert({
        organization_id: p,
        kind: "impersonation",
        title: `Attention : « ${hit.lookalike_domain} » imite ${session.organization.name}`,
        body: `${session.organization.name} vous prévient : ce domaine n'est pas le sien. Ignorez tout message qui en provient, en particulier les demandes de paiement.`,
        link: "/a-traiter",
      });
    }
    await db.from("domain_watch").update({ clients_warned: true }).eq("id", id);
    await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "protection.lookalike_partners_warned", metadata: { domain: hit.lookalike_domain, partners: partners.length } });
  } else {
    if (action === "report") await db.rpc("report_identifier_system", { org: session.organization.id, kind: "domain", raw: hit.lookalike_domain, verdict: "fraud" });
    await db.from("domain_watch").update({ status: action === "report" ? "reported" : "dismissed", resolved_by: session.userId, resolved_at: new Date().toISOString() }).eq("id", id);
    await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: `protection.lookalike_${action}`, metadata: { domain: hit.lookalike_domain } });
  }
  revalidatePath("/", "layout");
  if (returnTo) redirect(safeNext(returnTo));
}

// =============================================================================
// Changement de RIB certifié
// =============================================================================
export async function publishRibChange(_: ActionState, form: FormData): Promise<ActionState> {
  const session = await requirePermission("network.manage");
  const iban = String(form.get("iban") ?? "");
  const bank = String(form.get("bank") ?? "").slice(0, 80) || undefined;
  if (form.get("bankProof") !== "on") return { error: "Connectez votre banque pour prouver que le nouveau compte vous appartient." };
  const { requireVerifiedIdentity } = await import("@/core/account/verified");
  const unverified = await requireVerifiedIdentity(session.member.id);
  if (unverified) return { error: unverified };
  const refused = await consumeApproval(session, "rib.publish", form.get("approval_id"), iban);
  if (refused) return { error: refused };
  try {
    const r = await publishIbanChange({ organizationId: session.organization.id, userId: session.userId, iban, bank });
    revalidatePath("/", "layout");
    return { ok: `Nouvel IBAN certifié. ${r.notified} client(s) prévenu(s) par un canal sûr.` };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

const receiptSchema = z.object({ receiptId: z.uuid(), action: z.enum(["apply", "dismiss"]) });

export async function handleRibChange(form: FormData) {
  const session = await requirePermission("finance.write");
  const { receiptId, action } = receiptSchema.parse(Object.fromEntries(form));
  if (action === "apply") {
    await applyIbanChange({ organizationId: session.organization.id, userId: session.userId, receiptId });
  } else {
    await createAdminClient().from("certified_change_receipts").update({ status: "dismissed" }).eq("id", receiptId).eq("customer_org_id", session.organization.id);
  }
  revalidatePath("/", "layout");
  redirect("/a-traiter");
}

// =============================================================================
// Base de menaces
// =============================================================================
const reportSchema = z.object({
  value: z.string().min(3).max(300),
  category: z.enum(["fake_rib", "ceo_fraud", "phishing", "fake_advisor", "investment_scam", "other"]),
  /** Partenaire au nom duquel la fraude circule (facultatif) : déclenche l'alerte de quartier */
  counterpartyId: z.uuid().optional().or(z.literal("")),
});

export async function reportThreat(_: ActionState, form: FormData): Promise<ActionState> {
  const session = await requirePermission("alerts.resolve");
  const refused = await threatReportRefusal(session.organization.id);
  if (refused) return { error: refused };
  const parsed = reportSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Signalement invalide." };
  const d = detectKind(parsed.data.value);
  if (!d) return { error: "Format non reconnu (domaine, mail, IBAN, téléphone ou lien)." };
  // Pas de signalements en masse : 20 par jour et par entreprise
  if (await isLimited("threatReportOrg", session.organization.id)) return { error: "Vous avez déjà fait beaucoup de signalements aujourd'hui. Réessayez demain, ou écrivez-nous si c'est urgent." };
  const supabase = await createClient();
  // Fonction système (serveur seulement) : rôle vérifié ci-dessus, limite de 20 par jour appliquée juste avant
  const { error } = await createAdminClient().rpc("report_identifier_system", { org: session.organization.id, kind: d.kind, raw: d.value, verdict: "fraud" });
  if (error) return { error: "Signalement impossible pour le moment. Réessayez." };
  // Catégorie : renseignée si l'entrée n'en a pas encore (jamais d'écrasement d'une source officielle)
  const { data: entry } = await supabase.rpc("lookup_identifier", { kind: d.kind, raw: d.value });
  if (entry?.[0] && !entry[0].category) {
    await createAdminClient().from("reputation_entries").update({ category: parsed.data.category }).eq("id", entry[0].entry_id);
  }
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "threat.reported", metadata: { kind: d.kind, category: parsed.data.category } });
  // Alerte de quartier : les autres clients du partenaire usurpé (ou les détenteurs de ce faux IBAN) sont prévenus, sans savoir qui a signalé.
  const counterpartyId = parsed.data.counterpartyId || null;
  let warned = 0;
  if ((counterpartyId || d.kind === "iban") && (d.kind === "iban" || d.kind === "domain" || d.kind === "email")) {
    const r = await broadcastFraudForCounterparty({
      reporterOrgId: session.organization.id,
      counterpartyId,
      identifiers: [{ kind: d.kind, value: d.value }, ...(d.kind === "email" ? [{ kind: "domain" as const, value: d.value.split("@")[1] }] : [])],
      category: parsed.data.category,
    });
    warned = r.recipients;
  }
  revalidatePath("/protection");
  return {
    ok: `Merci : signalement enregistré. Il deviendra « confirmé » quand une autre entreprise le signalera aussi.${warned ? ` ${warned} entreprise(s) du réseau concernée(s) ont été prévenue(s), sans savoir qui a signalé.` : ""}`,
  };
}

const disputeSchema = z.object({
  entryId: z.uuid(),
  name: z.string().trim().min(2).max(120),
  email: z.email(),
  reason: z.string().trim().min(10, "Expliquez en quelques mots (10 caractères minimum).").max(2000),
});

export async function disputeThreat(_: ActionState, form: FormData): Promise<ActionState> {
  const session = await requirePermission("alerts.resolve");
  const parsed = disputeSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await createAdminClient().from("reputation_disputes").insert({
    entry_id: parsed.data.entryId,
    organization_id: session.organization.id,
    requester_name: parsed.data.name,
    requester_email: parsed.data.email,
    reason: parsed.data.reason,
  });
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "threat.disputed", metadata: { entry: parsed.data.entryId } });
  return { ok: "Contestation enregistrée. Notre équipe l'examine sous 72 h ; l'inscription est marquée « contestée » en attendant." };
}

// =============================================================================
// Mini-formations
// =============================================================================
const trainingSchema = z.object({ moduleId: z.string().max(60), alertId: z.uuid().optional().or(z.literal("")), score: z.coerce.number().int().min(0), total: z.coerce.number().int().min(1) });

export async function saveTraining(form: FormData) {
  const session = await requirePermission("network.request");
  const p = trainingSchema.parse(Object.fromEntries(form));
  const supabase = await createClient();
  await supabase.from("training_completions").insert({
    organization_id: session.organization.id,
    member_id: session.member.id,
    module_id: p.moduleId,
    alert_id: p.alertId || null,
    score: Math.min(p.score, p.total),
    total: p.total,
  });
  revalidatePath("/protection/formations");
}
