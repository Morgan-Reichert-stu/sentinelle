"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * VÉRIFICATION DU COMPTE, après l'inscription (étapes 4 à 6).
 *  4. Identité de la personne : attestation d'un partenaire agréé (cabinet, banque) qui l'a déjà vérifiée.
 *  5. Lien avec l'entreprise : dirigeant au Registre national des entreprises (comparé en direct),
 *     sinon délégation validée par le dirigeant (mail avec lien).
 *  6. Téléphone de confiance : associé par QR code (connecté au même compte).
 * Seul le résultat est conservé.
 */
export type VerifyState = { ok?: string; error?: string } | undefined;

const PATH = "/inscription/verification";
const done = (ok: string): VerifyState => (revalidatePath(PATH), { ok });

/* ---------- 4. Identité de la personne ---------- */
export async function proveMyIdentity(): Promise<VerifyState> {
  const s = await getSession();
  const db = createAdminClient();
  const { data: att } = await db.from("partner_portfolios").select("id").eq("client_org_id", s.organization.id).eq("status", "active").eq("attest_identity", true).limit(1).maybeSingle();
  if (!att) return { error: "Aucun cabinet ni aucune banque n'a attesté votre identité." };
  await db.from("organization_members").update({ identity_method: "partner", identity_verified_at: new Date().toISOString() }).eq("id", s.member.id);
  await audit({ organizationId: s.organization.id, actorUserId: s.userId, action: "account.identity_verified", metadata: { method: "partner" } });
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
  if (!found) return { error: `« ${s.member.fullName} » ne figure pas parmi les dirigeants inscrits au registre. Demandez la délégation du dirigeant.` };
  await db.from("organizations").update({ representative_name: s.member.fullName, representative_registry_match: true, representative_role: found.role }).eq("id", s.organization.id);
  await db.from("organization_members").update({ org_link_method: "registry", org_link_verified_at: new Date().toISOString() }).eq("id", s.member.id);
  await audit({ organizationId: s.organization.id, actorUserId: s.userId, action: "account.org_link_verified", metadata: { method: "registry", source: reg.source } });
  return done(`Vous figurez au registre : ${found.role ?? "dirigeant"}.`);
}

export type DelegationState = { ok?: string; error?: string; recentDomain?: boolean } | undefined;

/** Mail au dirigeant avec un lien de validation (src/core/security/delegation.ts). */
export async function startDelegation(_: DelegationState, form: FormData): Promise<DelegationState> {
  const s = await getSession();
  const email = z.string().trim().email("Adresse du dirigeant invalide.").safeParse(form.get("email"));
  if (!email.success) return { error: email.error.issues[0].message };
  const { isLimited, TOO_MANY } = await import("@/core/security/rate-limit");
  if (await isLimited("delegationUser", s.userId)) return { error: TOO_MANY };
  const db = createAdminClient();
  const { data: m } = await db.from("organization_members").select("job_title").eq("id", s.member.id).single();
  // Le lien part TOUJOURS vers l'adresse officielle (APP_URL), jamais vers un hôte tiré des en-têtes de la requête
  const { requestDelegation } = await import("@/core/security/delegation");
  const r = await requestDelegation({ id: s.member.id, organizationId: s.organization.id, userId: s.userId, fullName: s.member.fullName, email: s.member.email, jobTitle: m?.job_title }, email.data);
  if ("error" in r) return { error: r.error, recentDomain: "recentDomain" in r ? r.recentDomain : undefined };
  return { ok: `Demande envoyée à ${r.to}. Le lien est valable 7 jours : cette étape se cochera dès qu'il aura confirmé.` };
}

export async function myDelegationStatus() {
  const s = await getSession();
  const { delegationStatus } = await import("@/core/security/delegation");
  return delegationStatus(s.member.id);
}

/* ---------- 6. Téléphone de confiance ---------- */
/** QR code à scanner avec le téléphone, connecté au même compte. */
export async function startPhoneLink(): Promise<{ error?: string; id?: string; url?: string; svg?: string }> {
  const s = await getSession();
  const { isLimited, TOO_MANY } = await import("@/core/security/rate-limit");
  if (await isLimited("deviceLinkUser", s.userId)) return { error: TOO_MANY };
  const { createPhoneLink } = await import("@/core/security/phone-link");
  return createPhoneLink(s.userId, s.member.id);
}

export async function phoneLinkDone(id: string): Promise<"pending" | "linked" | "expired" | "unknown"> {
  const s = await getSession();
  const { phoneLinkStatus } = await import("@/core/security/phone-link");
  const st = await phoneLinkStatus(s.userId, id);
  if (st === "linked") revalidatePath(PATH);
  return st;
}
