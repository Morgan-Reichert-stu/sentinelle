"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { lookupCompanyRecord } from "@/core/directory/directory";
import { isValidSiren, newToken, normalizeSiren } from "@/core/network/identity";
import { activatePortfolio, isPartnerKind } from "@/core/partners/portfolio";
import { isValidIban } from "@/lib/iban";
import { createAdminClient } from "@/lib/supabase/admin";

export type PortfolioState = { error?: string; ok?: string; link?: string } | undefined;

/** Seuls les partenaires AGRÉÉS (habilitation vérifiée) peuvent équiper et attester. */
async function approvedPartner() {
  const session = await requirePermission("network.invite");
  if (!isPartnerKind(session.organization.kind)) throw new Error("Réservé aux partenaires (cabinets, assureurs, banques).");
  const { data: org } = await createAdminClient().from("organizations").select("partner_status").eq("id", session.organization.id).single();
  return { session, approved: org?.partner_status === "approved" };
}

// -----------------------------------------------------------------------------
// Agrément du partenaire
// -----------------------------------------------------------------------------
export async function requestApproval(_: PortfolioState, form: FormData): Promise<PortfolioState> {
  const session = await requirePermission("settings.manage");
  if (!isPartnerKind(session.organization.kind)) return { error: "Réservé aux partenaires." };
  const reg = z.string().trim().min(4, "Indiquez votre numéro d'inscription ou d'agrément.").max(60).safeParse(form.get("registration"));
  if (!reg.success) return { error: reg.error.issues[0].message };
  // Production : vérification auprès du registre officiel (Ordre, ORIAS, liste des établissements agréés par l'ACPR).
  const demo = process.env.DEMO_MODE === "true";
  await createAdminClient()
    .from("organizations")
    .update({ partner_registration: reg.data, partner_status: demo ? "approved" : "pending", partner_approved_at: demo ? new Date().toISOString() : null })
    .eq("id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "partner.approval_requested", metadata: { simulated: demo } });
  revalidatePath("/portefeuille");
  return { ok: demo ? "Habilitation vérifiée (mode démo : registre officiel simulé). Vous pouvez équiper vos clients." : "Demande envoyée : votre habilitation sera vérifiée auprès du registre officiel." };
}

// -----------------------------------------------------------------------------
// Équiper un client
// -----------------------------------------------------------------------------
const equipSchema = z.object({
  siren: z.string().trim(),
  email: z.union([z.literal(""), z.email("Adresse mail invalide.")]).optional(),
  attest: z.literal("on").optional(),
  iban: z.string().trim().optional(),
  bankName: z.string().trim().max(80).optional(),
});

export async function equipClient(_: PortfolioState, form: FormData): Promise<PortfolioState> {
  const { session, approved } = await approvedPartner();
  if (!approved) return { error: "Faites d'abord vérifier votre habilitation : seuls les partenaires agréés peuvent équiper des clients." };
  const parsed = equipSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const siren = normalizeSiren(d.siren);
  if (!isValidSiren(siren)) return { error: "SIREN invalide : 9 chiffres avec une clé de contrôle correcte." };
  const isBank = session.organization.kind === "bank";
  const attest = d.attest === "on";
  let iban: string | null = null;
  if (isBank && attest) {
    iban = (d.iban ?? "").replace(/\s/g, "").toUpperCase();
    if (!isValidIban(iban)) return { error: "IBAN du compte ouvert invalide." };
  }

  const db = createAdminClient();
  const record = await lookupCompanyRecord(siren);
  const { data: existing } = await db.from("organizations").select("id, name").eq("siren", siren).maybeSingle();
  const { data: dup } = await db.from("partner_portfolios").select("id, status").eq("partner_org_id", session.organization.id).eq("siren", siren).in("status", ["invited", "pending", "active"]).maybeSingle();
  if (dup) return { error: dup.status === "active" ? "Ce client est déjà dans votre portefeuille." : "Une demande est déjà en cours pour ce client." };
  const name = existing?.name ?? record?.name;
  if (!name) return { error: "Entreprise introuvable au registre. Vérifiez le SIREN." };

  const base = {
    partner_org_id: session.organization.id,
    siren,
    company_name: name,
    email: d.email || null,
    attest_identity: attest,
    attest_iban: iban,
    attest_iban_bank: isBank && attest ? d.bankName || session.organization.name : null,
    via: isBank ? "bank_account_opening" : "partner",
    invited_by: session.member.id,
  };

  if (existing) {
    // Le client a déjà son espace : il doit accepter dans « À traiter »
    await db.from("partner_portfolios").insert({ ...base, client_org_id: existing.id, status: "pending" });
    await db.from("org_notifications").insert({
      organization_id: existing.id,
      kind: "info",
      title: `${session.organization.name} souhaite suivre votre protection`,
      body: "Acceptez pour partager votre niveau de protection (jamais vos mails ni vos coordonnées bancaires).",
      link: "/a-traiter",
    });
    await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "partner.client_requested", metadata: { siren } });
    revalidatePath("/portefeuille");
    return { ok: `${name} a déjà un espace Sentinelle : la demande lui est envoyée, il l'acceptera dans « À traiter ».` };
  }

  const { token, hash } = newToken();
  await db.from("partner_portfolios").insert({ ...base, status: "invited", token_hash: hash });
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "partner.client_invited", metadata: { siren, attested: attest } });
  revalidatePath("/portefeuille");
  // Production : mail envoyé au client. Démo : lien affiché.
  return { ok: `Invitation créée pour ${name}${attest ? ", avec votre attestation" : ""}.`, link: `/signup?partner=${token}` };
}

// -----------------------------------------------------------------------------
// Côté client : accepter, refuser, retirer l'accès
// -----------------------------------------------------------------------------
export async function respondToPartner(form: FormData) {
  const session = await requirePermission("settings.manage");
  const id = z.uuid().parse(form.get("id"));
  const accept = form.get("accept") === "true";
  const db = createAdminClient();
  const { data: row } = await db.from("partner_portfolios").select("id, status, client_org_id").eq("id", id).single();
  if (!row || row.client_org_id !== session.organization.id || row.status !== "pending") return;
  if (accept) await activatePortfolio(id, session.organization.id, session.userId);
  else {
    await db.from("partner_portfolios").update({ status: "declined", responded_at: new Date().toISOString() }).eq("id", id);
    await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "partner.portfolio_declined", entityId: id });
  }
  revalidatePath("/", "layout");
}

export async function revokePartner(form: FormData) {
  const session = await requirePermission("settings.manage");
  const id = z.uuid().parse(form.get("id"));
  const db = createAdminClient();
  await db.from("partner_portfolios").update({ status: "revoked", responded_at: new Date().toISOString() }).eq("id", id).eq("client_org_id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "partner.portfolio_revoked", entityId: id });
  revalidatePath("/reseau");
}
