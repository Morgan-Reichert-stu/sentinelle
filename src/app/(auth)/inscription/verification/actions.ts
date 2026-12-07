"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { hashToken, newCode } from "@/core/network/identity";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * VÉRIFICATION DU COMPTE, après l'inscription (étapes 4 à 6).
 *  4. Identité de la personne : identité numérique, pièce + selfie (prestataire certifié), attestation partenaire.
 *  5. Lien avec l'entreprise : dirigeant au Registre national des entreprises (comparé en direct),
 *     sinon délégation validée par le dirigeant (mail avec lien), ou code envoyé par courrier au siège.
 *  6. Téléphone de confiance : code par SMS.
 * En démo, les services tiers (fournisseur d'identité, SMS, courrier) sont SIMULÉS et l'écran le dit :
 * le code est alors renvoyé à l'écran. Seul le résultat est conservé (jamais de pièce ni de code en clair).
 */
export type VerifyState = { ok?: string; error?: string; demoCode?: string } | undefined;

const PATH = "/inscription/verification";
const done = (ok: string): VerifyState => (revalidatePath(PATH), { ok });

async function challenge(memberId: string, kind: "mail" | "sms" | "delegation", target: string | null) {
  const code = newCode();
  await createAdminClient().from("signup_challenges").insert({
    member_id: memberId,
    kind,
    target,
    code_hash: hashToken(code),
    expires_at: new Date(Date.now() + (kind === "mail" ? 15 * 86_400_000 : 15 * 60_000)).toISOString(),
  });
  return code;
}

async function consume(memberId: string, kind: "mail" | "sms" | "delegation", code: string) {
  const db = createAdminClient();
  const { data: c } = await db.from("signup_challenges").select("*").eq("member_id", memberId).eq("kind", kind).is("used_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!c || new Date(c.expires_at) < new Date()) return { error: "Code expiré : demandez-en un nouveau." } as const;
  if (c.attempts >= 5) return { error: "Trop d'essais : demandez un nouveau code." } as const;
  if (c.code_hash !== hashToken(code.trim())) {
    await db.from("signup_challenges").update({ attempts: c.attempts + 1 }).eq("id", c.id);
    return { error: "Code incorrect." } as const;
  }
  await db.from("signup_challenges").update({ used_at: new Date().toISOString() }).eq("id", c.id);
  return { target: c.target } as const;
}

/* ---------- 4. Identité de la personne ---------- */
export async function proveMyIdentity(method: "digital_id" | "id_document" | "partner"): Promise<VerifyState> {
  const s = await getSession();
  const db = createAdminClient();
  if (method === "partner") {
    const { data: att } = await db.from("partner_portfolios").select("id").eq("client_org_id", s.organization.id).eq("status", "active").eq("attest_identity", true).limit(1).maybeSingle();
    if (!att) return { error: "Aucun cabinet ni aucune banque n'a attesté votre identité." };
  } else if (!env.DEMO_MODE) {
    return { error: "Ce fournisseur d'identité n'est pas encore raccordé." };
  }
  await db.from("organization_members").update({ identity_method: method, identity_verified_at: new Date().toISOString() }).eq("id", s.member.id);
  await audit({ organizationId: s.organization.id, actorUserId: s.userId, action: "account.identity_verified", metadata: { method, simulated: method !== "partner" } });
  return done("Identité vérifiée.");
}

/* ---------- 5. Lien avec l'entreprise ---------- */
export async function checkRegistryLink(): Promise<VerifyState> {
  const s = await getSession();
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("siren").eq("id", s.organization.id).single();
  if (!org?.siren) return { error: "Indiquez d'abord le SIREN de l'entreprise." };
  const { registryRepresentatives, matchRepresentative } = await import("@/core/lookups/representatives");
  const reg = await registryRepresentatives(org.siren);
  if (!reg) return { error: "Registre indisponible pour le moment : choisissez une autre méthode ou réessayez." };
  const found = matchRepresentative(s.member.fullName, reg.list);
  if (!found) return { error: `« ${s.member.fullName} » ne figure pas parmi les dirigeants inscrits au registre. Choisissez la délégation ou le courrier.` };
  await db.from("organizations").update({ representative_name: s.member.fullName, representative_registry_match: true, representative_role: found.role }).eq("id", s.organization.id);
  await db.from("organization_members").update({ org_link_method: "registry", org_link_verified_at: new Date().toISOString() }).eq("id", s.member.id);
  await audit({ organizationId: s.organization.id, actorUserId: s.userId, action: "account.org_link_verified", metadata: { method: "registry", source: reg.source } });
  return done(`Vous figurez au registre : ${found.role ?? "dirigeant"}.`);
}

export type DelegationState = { ok?: string; error?: string; demoUrl?: string } | undefined;

/** Mail au dirigeant avec un lien de validation (src/core/security/delegation.ts). */
export async function startDelegation(_: DelegationState, form: FormData): Promise<DelegationState> {
  const s = await getSession();
  const email = z.string().trim().email("Adresse du dirigeant invalide.").safeParse(form.get("email"));
  if (!email.success) return { error: email.error.issues[0].message };
  const { isLimited, TOO_MANY } = await import("@/core/security/rate-limit");
  if (await isLimited("delegationUser", s.userId)) return { error: TOO_MANY };
  const db = createAdminClient();
  const { data: m } = await db.from("organization_members").select("job_title").eq("id", s.member.id).single();
  const { headers } = await import("next/headers");
  const h = await headers();
  const origin = h.get("origin") ?? (h.get("host") ? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}` : "");
  const { requestDelegation } = await import("@/core/security/delegation");
  const r = await requestDelegation({ id: s.member.id, organizationId: s.organization.id, userId: s.userId, fullName: s.member.fullName, email: s.member.email, jobTitle: m?.job_title }, email.data, origin);
  if ("error" in r) return { error: r.error };
  return { ok: `Demande envoyée à ${r.to}. Le lien est valable 7 jours : cette étape se cochera dès qu'il aura confirmé.`, demoUrl: r.demoUrl };
}

export async function myDelegationStatus() {
  const s = await getSession();
  const { delegationStatus } = await import("@/core/security/delegation");
  return delegationStatus(s.member.id);
}

export async function startMailCode(): Promise<VerifyState> {
  const s = await getSession();
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("name, address").eq("id", s.organization.id).single();
  if (!org?.address) return { error: "Adresse du siège inconnue : complétez la fiche de l'entreprise, ou choisissez la délégation." };
  // Un courrier à la fois : le précédent reste valable 15 jours
  const { data: pending } = await db.from("signup_challenges").select("id").eq("member_id", s.member.id).eq("kind", "mail").is("used_at", null).gt("expires_at", new Date().toISOString()).limit(1).maybeSingle();
  if (pending && !env.DEMO_MODE) return { ok: `Un courrier est déjà en route vers ${org.address}. Saisissez le code qu'il contient.` };
  const code = await challenge(s.member.id, "mail", org.address);
  const { sendPostalCode } = await import("@/core/providers/postal");
  const sent = await sendPostalCode({ company: org.name, address: org.address, recipient: s.member.fullName, code });
  if (!sent.ok) return { error: sent.error };
  await audit({ organizationId: s.organization.id, actorUserId: s.userId, action: "account.mail_code_requested", metadata: { provider: sent.provider } });
  return { ok: `Courrier envoyé au siège : ${org.address} (arrivée sous 2 à 4 jours ouvrés).`, demoCode: sent.provider === "simulated" ? code : undefined };
}

export async function confirmOrgLink(kind: "mail", code: string): Promise<VerifyState> {
  const s = await getSession();
  const r = await consume(s.member.id, kind, code);
  if ("error" in r) return { error: r.error };
  await createAdminClient().from("organization_members").update({ org_link_method: kind, org_link_verified_at: new Date().toISOString() }).eq("id", s.member.id);
  await audit({ organizationId: s.organization.id, actorUserId: s.userId, action: "account.org_link_verified", metadata: { method: kind } });
  return done("Code du courrier validé.");
}

/* ---------- 6. Téléphone de confiance ---------- */
/** Voie principale : QR code à scanner avec le téléphone, connecté au même compte. */
export async function startPhoneLink(): Promise<{ error?: string; id?: string; url?: string; svg?: string }> {
  const s = await getSession();
  const { isLimited, TOO_MANY } = await import("@/core/security/rate-limit");
  if (await isLimited("deviceLinkUser", s.userId)) return { error: TOO_MANY };
  const { headers } = await import("next/headers");
  const h = await headers();
  const origin = h.get("origin") ?? (h.get("host") ? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}` : "");
  const { createPhoneLink } = await import("@/core/security/phone-link");
  return createPhoneLink(s.userId, s.member.id, origin);
}

export async function phoneLinkDone(id: string): Promise<"pending" | "linked" | "expired" | "unknown"> {
  const s = await getSession();
  const { phoneLinkStatus } = await import("@/core/security/phone-link");
  const st = await phoneLinkStatus(s.userId, id);
  if (st === "linked") revalidatePath(PATH);
  return st;
}

/* Voie de secours (démo) : code par SMS */
export async function startPhone(_: VerifyState, form: FormData): Promise<VerifyState> {
  const s = await getSession();
  if (!env.DEMO_MODE) return { error: "L'envoi de SMS n'est pas encore disponible : associez votre téléphone avec le QR code." };
  const phone = String(form.get("phone") ?? "").replace(/[^\d+]/g, "");
  if (!/^(\+33|0)[67]\d{8}$/.test(phone)) return { error: "Indiquez un numéro de mobile français (06 ou 07)." };
  const code = await challenge(s.member.id, "sms", phone);
  return { ok: "Code envoyé par SMS.", demoCode: env.DEMO_MODE ? code : undefined };
}

export async function confirmPhone(code: string): Promise<VerifyState> {
  const s = await getSession();
  const r = await consume(s.member.id, "sms", code);
  if ("error" in r) return { error: r.error };
  await createAdminClient().from("organization_members").update({ phone: r.target, phone_verified_at: new Date().toISOString(), phone_method: "sms" }).eq("id", s.member.id);
  await audit({ organizationId: s.organization.id, actorUserId: s.userId, action: "account.phone_verified" });
  return done("Téléphone de confiance vérifié.");
}
