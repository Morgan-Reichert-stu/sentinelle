"use server";

import { resolveTxt } from "node:dns/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { consumeApproval } from "@/core/auth/approvals";
import { requirePermission } from "@/core/auth/session";
import { sanctionGuard } from "@/core/staff/sanctions";
import { audit } from "@/core/audit/log";
import { channelHash, isValidSiren, newCode, newToken, normalizeChannel, normalizeSiren, slugify } from "@/core/network/identity";
import { isLimited } from "@/core/security/rate-limit";
import { lookupCompanyRecord } from "@/core/directory/directory";
import { recomputeLevel } from "@/core/network/registry";
import { isValidIban } from "@/lib/iban";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type StepState = { error?: string; ok?: string; link?: string } | undefined;

const done = (msg: string): StepState => {
  revalidatePath("/reseau", "layout");
  return { ok: msg };
};

// =============================================================================
// CERTIFICATION — étape 1 : identité (registre des entreprises)
// =============================================================================
export async function verifyIdentity(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const siren = normalizeSiren(String(form.get("siren") ?? ""));
  if (!isValidSiren(siren)) return { error: "SIREN invalide : 9 chiffres avec une clé de contrôle correcte." };

  const db = createAdminClient();
  const org = session.organization;
  const { data: current } = await db.from("organizations").select("siren").eq("id", org.id).single();
  // Une page certifiée ne change jamais d'entreprise : ses preuves (dirigeant, IBAN, contacts) ne valent que pour ce SIREN.
  if (current?.siren && current.siren !== siren) {
    await audit({ organizationId: org.id, actorUserId: session.userId, action: "network.siren_change_refused", metadata: { siren } });
    return { error: "Votre espace est déjà rattaché à un autre SIREN. Pour en changer, contactez le support : vos preuves devront être refaites." };
  }
  const { data: taken } = await db.from("organizations").select("id").eq("siren", siren).neq("id", org.id).maybeSingle();
  if (taken) return { error: "Ce SIREN est déjà revendiqué par une autre page. Contactez-nous pour une contestation." };

  const entry = await lookupCompanyRecord(siren);
  // Un SIREN absent du registre n'est jamais « vérifié »
  if (!entry) return { error: "SIREN introuvable au registre des entreprises. Vérifiez le numéro." };
  const first = !current?.siren;
  await db
    .from("organizations")
    .update({
      siren,
      registry_verified: true,
      name: entry?.name ?? org.name,
      address: entry?.address ?? null,
      slug: slugify(entry?.name ?? org.name) || null,
      // Première revendication : aucune preuve antérieure ne peut être reprise pour cette entreprise
      ...(first ? { representative_verified: false, representative_registry_match: false, representative_name: null, representative_role: null, representative_identity_method: null, representative_identity_at: null } : {}),
    })
    .eq("id", org.id);
  if (first) await db.from("org_channels").update({ status: "pending", verified_at: null }).eq("organization_id", org.id).in("kind", ["iban", "contact"]);
  const level = await recomputeLevel(org.id);
  await audit({ organizationId: org.id, actorUserId: session.userId, action: "network.identity_verified", metadata: { siren, found: true } });
  if (level === 0) return done("SIREN enregistré. Pour atteindre le niveau 1, prouvez votre lien avec l'entreprise (vérification du compte, étape 5).");
  return done(`Entreprise trouvée au registre : ${entry.name} (${entry.legalForm}).`);
}

// =============================================================================
// Étape 2 : domaine de messagerie (enregistrement DNS TXT)
// =============================================================================
export async function addDomain(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const domain = normalizeChannel("domain", String(form.get("domain") ?? ""));
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return { error: "Nom de domaine invalide (ex. mon-entreprise.fr)." };
  const { error } = await createAdminClient().from("org_channels").insert({
    organization_id: session.organization.id,
    kind: "domain",
    value: domain,
    value_hash: channelHash("domain", domain),
    challenge: `sentinelle-verification=${newCode()}${newCode()}`,
  });
  if (error) return { error: "Ce domaine est déjà déclaré." };
  return done("Domaine ajouté : publiez l'enregistrement DNS ci-dessous puis cliquez sur « Vérifier ».");
}

export async function verifyDomain(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const id = z.uuid().parse(form.get("channelId"));
  const db = createAdminClient();
  const { data: ch } = await db.from("org_channels").select("*").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!ch || ch.kind !== "domain") return { error: "Domaine introuvable." };

  // Vérification RÉELLE : lecture de l'enregistrement TXT public du domaine.
  let found = false;
  try {
    const records = await resolveTxt(ch.value);
    found = records.some((r) => r.join("") === ch.challenge);
  } catch {
    found = false;
  }
  if (!found) return { error: "Enregistrement TXT introuvable. La propagation DNS peut prendre quelques minutes." };
  // Même avec un enregistrement DNS valide : jamais de domaine sosie ni de domaine tout juste créé (niveau 2)
  const { domainCertificationRefusal } = await import("@/core/network/trust-rules");
  const refusal = await domainCertificationRefusal(session.organization.id, ch.value);
  if (refusal) {
    await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.domain_refused", metadata: { domain: ch.value, reason: refusal.code } });
    return { error: refusal.error };
  }

  await db.from("org_channels").update({ status: "verified", proof: "dns_txt", verified_at: new Date().toISOString() }).eq("id", id);
  await db.from("organizations").update({ email_domains: [...new Set([...(await currentDomains(session.organization.id)), ch.value])] }).eq("id", session.organization.id);
  await recomputeLevel(session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.domain_verified", metadata: { domain: ch.value } });
  return done(`Domaine ${ch.value} certifié.`);
}

// Preuves de domaine sans DNS (src/core/network/domain-proof.ts)
export async function checkDomainRegistry(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const id = z.uuid().parse(form.get("channelId"));
  const { data: ch } = await createAdminClient().from("org_channels").select("value, kind").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!ch || ch.kind !== "domain") return { error: "Domaine introuvable." };
  const { certifyByRegistry } = await import("@/core/network/domain-proof");
  const r = await certifyByRegistry(session.organization.id, ch.value, session.userId);
  return r.ok ? done(`Domaine ${ch.value} certifié : l'annuaire officiel indique « ${r.holder} » comme titulaire.`) : { error: r.error };
}

export async function sendDomainMailboxLink(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const id = z.uuid().parse(form.get("channelId"));
  const mailbox = String(form.get("mailbox") ?? "");
  const { data: ch } = await createAdminClient().from("org_channels").select("value, kind").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!ch || ch.kind !== "domain") return { error: "Domaine introuvable." };
  const { requestMailboxProof, RESERVED_MAILBOXES } = await import("@/core/network/domain-proof");
  if (!(RESERVED_MAILBOXES as readonly string[]).includes(mailbox)) return { error: "Choisissez une des adresses proposées." };
  const r = await requestMailboxProof({ orgId: session.organization.id, userId: session.userId, domain: ch.value, mailbox: mailbox as (typeof RESERVED_MAILBOXES)[number] });
  return r.ok ? done(`Lien envoyé à ${r.to}. La personne qui lit cette boîte n'a qu'à cliquer sur « Confirmer » (valable 48 heures).`) : { error: r.error };
}

export async function askPartnerForDomain(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const id = z.uuid().parse(form.get("channelId"));
  const db = createAdminClient();
  const { data: ch } = await db.from("org_channels").select("value, kind").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!ch || ch.kind !== "domain") return { error: "Domaine introuvable." };
  const { data: partners } = await db.from("partner_portfolios").select("partner_org_id").eq("client_org_id", session.organization.id).eq("status", "active");
  if (!partners?.length) return { error: "Aucun partenaire (banque, cabinet, assureur) n'est relié à votre espace." };
  await db.from("org_notifications").insert(
    partners.map((p) => ({
      organization_id: p.partner_org_id,
      kind: "info" as const,
      title: `${session.organization.name} demande de l'aide pour certifier son domaine`,
      body: `Domaine : ${ch.value}. Votre client peut faire envoyer un lien à admin@${ch.value} ou publier un enregistrement DNS depuis « Mon entreprise > Certification ». Aidez-le, ou transmettez à son prestataire informatique.`,
      link: "/portefeuille",
    })),
  );
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.domain_help_requested", metadata: { domain: ch.value, partners: partners.length } });
  return done("Votre partenaire est prévenu : il vous recontactera pour vous aider.");
}

async function currentDomains(orgId: string) {
  const { data } = await createAdminClient().from("organizations").select("email_domains").eq("id", orgId).single();
  return data?.email_domains ?? [];
}

// =============================================================================
// Étape 3 : coordonnées bancaires (preuve par la banque)
// =============================================================================
export async function addIban(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const iban = normalizeChannel("iban", String(form.get("iban") ?? ""));
  const bank = String(form.get("bank") ?? "").slice(0, 80);
  if (!isValidIban(iban)) return { error: "IBAN invalide (clé de contrôle incorrecte)." };
  const { requireVerifiedIdentity } = await import("@/core/account/verified");
  const unverified = await requireVerifiedIdentity(session.member.id);
  if (unverified) return { error: unverified };
  const refused = await consumeApproval(session, "iban.add", form.get("approval_id"), String(form.get("iban") ?? ""));
  if (refused) return { error: refused };
  const db = createAdminClient();
  const { error } = await db.from("org_channels").insert({
    organization_id: session.organization.id,
    kind: "iban",
    value: iban,
    value_hash: channelHash("iban", iban),
    label: bank || null,
  });
  if (error) return { error: "Cet IBAN est déjà déclaré." };
  return done("IBAN déclaré : il sera certifié dès que votre banque, partenaire de Sentinelle, l'aura attesté.");
}

// =============================================================================
// Étape 4 : dirigeant (correspondance avec le registre)
// =============================================================================
export async function verifyRepresentative(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const fullName = String(form.get("fullName") ?? "").trim().slice(0, 120);
  if (fullName.split(/\s+/).length < 2) return { error: "Indiquez le prénom et le nom du dirigeant." };
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("siren").eq("id", session.organization.id).single();
  if (!org?.siren) return { error: "Vérifiez d'abord l'entreprise au registre (étape 1)." };
  const { registryRepresentatives, matchRepresentative } = await import("@/core/lookups/representatives");
  const reg = await registryRepresentatives(org.siren);
  if (!reg) return { error: "Registre national des entreprises momentanément indisponible. Réessayez dans un instant." };
  const found = matchRepresentative(fullName, reg.list);
  if (!found) {
    return { error: `« ${fullName} » ne figure pas parmi les dirigeants inscrits au Registre national des entreprises pour ce SIREN.` };
  }
  await db.from("organizations").update({
    representative_name: fullName,
    representative_registry_match: true,
    representative_role: found.role ?? null,
  }).eq("id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.representative_registry", metadata: { match: true, source: reg.source } });
  return done(`${fullName} est bien inscrit au registre (${found.role ?? "dirigeant"}). Dernière étape : prouver son identité.`);
}

/**
 * Preuve d'identité du dirigeant : attestation d'un partenaire agréé (cabinet, banque) qui a déjà
 * vérifié son identité. Seul le résultat est conservé.
 */
export async function proveIdentity(): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const method = "partner";
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("representative_name, representative_registry_match").eq("id", session.organization.id).single();
  if (!org?.representative_name) return { error: "Indiquez d'abord le dirigeant." };
  const { data: att } = await db.from("partner_portfolios").select("id").eq("client_org_id", session.organization.id).eq("status", "active").eq("attest_identity", true).limit(1).maybeSingle();
  if (!att) return { error: "Aucun cabinet ni aucune banque n'a encore attesté votre identité." };
  await db.from("organizations").update({ representative_identity_method: method, representative_identity_at: new Date().toISOString(), representative_verified: true }).eq("id", session.organization.id);
  await recomputeLevel(session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.representative_verified", metadata: { method } });
  revalidatePath("/reseau/certification");
  return done(`Identité de ${org.representative_name} prouvée par l'attestation d'un partenaire agréé.`);
}

// =============================================================================
// Page entreprise
// =============================================================================
const pageSchema = z.object({
  description: z.string().trim().max(600),
  website: z.string().trim().max(200),
  payment_terms: z.string().trim().max(300),
  security_policy: z.string().trim().max(600),
});

export async function updatePage(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const parsed = pageSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Un des champs est trop long." };
  const website = parsed.data.website && !/^https?:\/\//.test(parsed.data.website) ? `https://${parsed.data.website}` : parsed.data.website;
  await createAdminClient()
    .from("organizations")
    .update({ ...parsed.data, website: website || null })
    .eq("id", session.organization.id);
  return done("Page entreprise mise à jour.");
}

// =============================================================================
// Inviter un partenaire
// =============================================================================
const inviteSchema = z.object({
  counterpartyId: z.uuid(),
  email: z.email("Adresse email invalide"),
  message: z.string().trim().max(500).optional(),
});

export async function invitePartner(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.invite");
  const parsed = inviteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: cp } = await supabase.from("counterparties").select("id, name, siren").eq("id", parsed.data.counterpartyId).single();
  if (!cp) return { error: "Tiers introuvable." };

  const { token, hash } = newToken();
  const { error } = await supabase.from("network_invitations").insert({
    inviter_org_id: session.organization.id,
    invited_by: session.member.id,
    counterparty_id: cp.id,
    company_name: cp.name,
    email: parsed.data.email,
    siren: cp.siren,
    message: parsed.data.message || null,
    token_hash: hash,
  });
  if (error) return { error: error.message };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.invitation_sent", entityType: "counterparty", entityId: cp.id });
  revalidatePath("/reseau");
  revalidatePath("/partenaires");
  const { sendInvitationMail } = await import("@/core/network/invitation-mail");
  const sent = await sendInvitationMail({ to: parsed.data.email, inviterName: session.organization.name, companyName: cp.name, token, message: parsed.data.message });
  return { ok: sent ? `Invitation envoyée à ${parsed.data.email}.` : `Invitation créée, mais le mail n'a pas pu partir : transmettez ce lien à ${parsed.data.email}.`, link: `/rejoindre/${token}` };
}

// =============================================================================
// Répondre à une demande de vérification (côté partenaire)
// =============================================================================
const respondSchema = z.object({
  requestId: z.uuid(),
  verdict: z.enum(["confirmed", "denied"]),
  ibanLast4: z.string().trim().optional(),
  note: z.string().trim().max(500).optional(),
});

export async function respondToVerification(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.respond");
  // Répondre « Ce n'est pas nous » signale la fraude au réseau : même garde que les signalements
  const refused = await sanctionGuard(session.organization.id, "network");
  if (refused) return { error: refused };
  const parsed = respondSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Réponse invalide." };
  const { requestId, verdict, ibanLast4, note } = parsed.data;
  const db = createAdminClient();

  const { data: req } = await db.from("verification_requests").select("*").eq("id", requestId).eq("target_org_id", session.organization.id).single();
  if (!req) return { error: "Demande introuvable." };
  if (req.status !== "pending") return { error: "Cette demande a déjà reçu une réponse." };
  if (new Date(req.expires_at) < new Date()) {
    await db.from("verification_requests").update({ status: "expired" }).eq("id", requestId);
    return { error: "Cette demande a expiré." };
  }
  // Confirmation renforcée : pour un IBAN, il faut connaître les 4 derniers chiffres du VRAI compte
  // (rangés dans verification_secrets, illisible par l'entreprise interrogée).
  const { ibanProofMatches } = await import("@/core/network/verification");
  if (verdict === "confirmed" && !(await ibanProofMatches(requestId, ibanLast4))) {
    if (await isLimited("memberConfirmRequest", requestId)) {
      await db.from("verification_requests").update({ status: "expired" }).eq("id", requestId).eq("status", "pending");
      return { error: "Trop d'essais : cette demande est close. Votre client devra en envoyer une nouvelle." };
    }
    return { error: "Les 4 derniers caractères ne correspondent pas à l'IBAN de la demande. En cas de doute, répondez « Ce n'est pas nous »." };
  }

  await db
    .from("verification_requests")
    .update({ status: verdict, responded_by: session.userId, responded_at: new Date().toISOString(), response_note: note || null })
    .eq("id", requestId);

  const { applyVerificationOutcome } = await import("@/core/network/outcome");
  await applyVerificationOutcome(requestId);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: `network.verification_${verdict}`, entityType: "verification_request", entityId: requestId });
  return done(verdict === "denied" ? "Merci : votre client est prévenu et la fraude est signalée." : "Merci : votre client est prévenu que la demande est authentique.");
}

// =============================================================================
// Notifications
// =============================================================================
export async function markNotificationsRead() {
  const session = await requirePermission("network.request");
  const supabase = await createClient();
  await supabase.from("org_notifications").update({ is_read: true }).eq("organization_id", session.organization.id).eq("is_read", false);
  revalidatePath("/reseau");
}

/** Accepter une invitation avec un compte EXISTANT. */
export async function acceptInvitationAsCurrentOrg(form: FormData) {
  const session = await requirePermission("network.manage");
  const token = String(form.get("token") ?? "");
  const { acceptInvitation } = await import("@/core/network/invitations");
  let refused: string | null = null;
  try {
    await acceptInvitation(token, session.organization.id, session.userId);
  } catch (e) {
    refused = (e as Error).message;
  }
  if (refused !== null) {
    const safeToken = /^[A-Za-z0-9_-]{20,64}$/.test(token) ? token : "";
    redirect(`/rejoindre/${safeToken}?refus=${/SIREN/.test(refused) ? "siren" : /registre/.test(refused) ? "registre" : "invalide"}`);
  }
  redirect("/reseau?joined=1");
}


/** Marquer une alerte d'usurpation comme traitée. */
export async function markNotificationHandled(form: FormData) {
  const session = await requirePermission("network.request");
  const id = z.uuid().parse(form.get("id"));
  const supabase = await createClient();
  await supabase.from("org_notifications").update({ is_read: true }).eq("id", id).eq("organization_id", session.organization.id);
  revalidatePath("/", "layout");
  redirect("/a-traiter");
}
