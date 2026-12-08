"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { isValidSiren, normalizeSiren } from "@/core/network/identity";
import { activatePortfolio, isPartnerKind } from "@/core/partners/portfolio";
import { enrolClient, resendClientInvite } from "@/core/partners/enrolment";
import { proEmail } from "@/lib/pro-email";
import { isValidIban, normalizeIban } from "@/lib/iban";
import { createAdminClient } from "@/lib/supabase/admin";

export type PortfolioState = { error?: string; ok?: string; link?: string } | undefined;

/** Partenaire (cabinet, assureur, banque) connecté avec le droit d'inviter. */
async function partnerSession() {
  const session = await requirePermission("network.invite");
  const kind = session.organization.kind;
  if (!isPartnerKind(kind)) throw new Error("Réservé aux partenaires (cabinets, assureurs, banques).");
  return { session, kind };
}

// -----------------------------------------------------------------------------
// Habilitation : vérifiée à la main par l'équipe Sentinelle (/admin/partenaires)
// -----------------------------------------------------------------------------
/** Numéro déclaré (ancien espace sans candidature) ou réponse à une demande d'information de l'équipe. */
export async function submitRegistration(_: PortfolioState, form: FormData): Promise<PortfolioState> {
  const session = await requirePermission("settings.manage");
  if (!isPartnerKind(session.organization.kind)) return { error: "Réservé aux partenaires." };
  const reg = z.string().trim().min(4, "Indiquez votre numéro d'inscription ou d'agrément.").max(60).safeParse(form.get("registration"));
  if (!reg.success) return { error: reg.error.issues[0].message };
  const reply = z.string().trim().max(600, "600 caractères au plus.").safeParse(form.get("reply") ?? "");
  if (!reply.success) return { error: reply.error.issues[0].message };
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("partner_status, partner_review_note, partner_applied_at").eq("id", session.organization.id).single();
  if (!org || !["none", "info_requested"].includes(org.partner_status)) return { error: "Votre demande est déjà en cours de vérification." };
  const note = org.partner_status === "info_requested" && reply.data ? `Question : ${org.partner_review_note ?? "—"}\nRéponse : ${reply.data}`.slice(0, 1000) : org.partner_review_note;
  await db
    .from("organizations")
    .update({ partner_registration: reg.data.toUpperCase(), partner_status: "pending", partner_approved_at: null, partner_review_note: note, partner_applied_at: org.partner_applied_at ?? new Date().toISOString() })
    .eq("id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "partner.approval_requested" });
  revalidatePath("/portefeuille");
  return { ok: "Envoyé : l'équipe Sentinelle vérifie votre numéro sur le registre officiel." };
}

// -----------------------------------------------------------------------------
// Inscrire un client (partenaire agréé seulement)
// -----------------------------------------------------------------------------
const enrolSchema = z.object({
  siren: z.string().trim().min(1, "Indiquez le SIREN du client."),
  email: proEmail,
  attestDirector: z.literal("on", { error: "Attestez avoir vérifié l'identité du dirigeant." }),
  attestClient: z.literal("on", { error: "Attestez que l'entreprise est votre cliente." }),
  attestIban: z.literal("on").optional(),
  iban: z.string().trim().optional(),
  bankName: z.string().trim().max(80).optional(),
  supplierSeed: z.string().max(400_000).optional(),
});
const seedSchema = z.array(z.object({ name: z.string().trim().min(1).max(200), auxNum: z.string().trim().max(40).optional() })).max(2000);

export async function equipClient(_: PortfolioState, form: FormData): Promise<PortfolioState> {
  const { session, kind } = await partnerSession();
  const parsed = enrolSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const siren = normalizeSiren(d.siren);
  if (!isValidSiren(siren)) return { error: "SIREN invalide : 9 chiffres avec une clé de contrôle correcte." };
  let iban: string | null = null;
  if (kind === "bank" && d.attestIban === "on") {
    iban = normalizeIban(d.iban ?? "");
    if (!isValidIban(iban)) return { error: "IBAN du compte professionnel invalide." };
  }
  let supplierSeed: { name: string; auxNum?: string }[] = [];
  if (d.supplierSeed) {
    let raw: unknown = null;
    try {
      raw = JSON.parse(d.supplierSeed);
    } catch {
      raw = null;
    }
    const seed = seedSchema.safeParse(raw);
    if (!seed.success) return { error: "La liste des fournisseurs du FEC n'a pas pu être lue. Retirez le fichier ou choisissez-le à nouveau." };
    supplierSeed = seed.data;
  }
  const r = await enrolClient({
    partner: { orgId: session.organization.id, name: session.organization.name, kind, memberId: session.member.id, userId: session.userId },
    siren,
    email: d.email,
    attestDirector: true,
    attestClient: true,
    iban,
    bankName: d.bankName || null,
    supplierSeed,
  });
  revalidatePath("/portefeuille");
  return r.ok ? { ok: r.message, link: r.link } : { error: r.error };
}

export async function resendInvite(_: PortfolioState, form: FormData): Promise<PortfolioState> {
  const { session, kind } = await partnerSession();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { error: "Invitation inconnue." };
  const r = await resendClientInvite({ orgId: session.organization.id, name: session.organization.name, kind, userId: session.userId }, id.data);
  revalidatePath("/portefeuille");
  return r.ok ? { ok: r.message, link: r.link } : { error: r.error };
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
