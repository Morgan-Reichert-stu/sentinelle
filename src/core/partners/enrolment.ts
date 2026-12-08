import "server-only";
import { audit } from "@/core/audit/log";
import { lookupCompanyRecord } from "@/core/directory/directory";
import { channelHash, hashToken, newToken, normalizeChannel, slugify } from "@/core/network/identity";
import { recomputeLevel } from "@/core/network/registry";
import { sendMail } from "@/core/security/mailer";
import { recordConsent } from "@/app/conditions/acceptance";
import { PARTNER_CONSENT_VERSION, TERMS_VERSION } from "@/app/conditions/version";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { maskIban } from "@/lib/iban";
import { PARTNER_KINDS, type PartnerKind } from "./portfolio";

/**
 * INSCRIPTION DES ENTREPRISES PAR LES PARTENAIRES DE CONFIANCE (V1).
 * Une entreprise (TPE / PME) ne s'inscrit plus seule : sa banque, son cabinet ou son assureur l'inscrit.
 *  1. Le partenaire candidate (createPartnerApplication) : statut « pending », vérifié à la main par l'équipe.
 *  2. Une fois agréé, il inscrit un client (enrolClient) : l'entreprise est créée avec son attestation
 *     (SIREN au registre, dirigeant vérifié, IBAN pour une banque) et le client reçoit un lien par mail.
 *  3. Le client ouvre le lien, prouve son adresse par un code à 6 chiffres, accepte les conditions
 *     (activateClientEnrolment) : il arrive dans sa console, déjà certifié selon l'attestation.
 * L'entreprise reste invisible (pas de page publique, niveau 0) tant que le client n'a pas activé son espace.
 */

/** Durée de validité du lien d'invitation envoyé au client. */
export const INVITE_TTL_DAYS = 30;

type Db = ReturnType<typeof createAdminClient>;
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Adresse officielle de l'application (jamais un hôte tiré de la requête). */
const appUrl = () => env.APP_URL.replace(/\/$/, "");

/** Identifiant public unique de la page entreprise. */
async function uniqueSlug(db: Db, name: string): Promise<string | null> {
  const base = slugify(name).slice(0, 70);
  if (!base || base.length < 2) return null;
  for (let i = 0; i < 20; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const { data } = await db.from("organizations").select("id").eq("slug", candidate).maybeSingle();
    if (!data) return candidate;
  }
  return null;
}

/** La personne fait-elle déjà partie d'un espace (actif) ? Une personne = un espace par ce chemin. */
async function alreadyMember(db: Db, userId: string) {
  const { data } = await db.from("organization_members").select("id").eq("user_id", userId).eq("is_active", true).limit(1).maybeSingle();
  return !!data;
}

/** L'entreprise est-elle inscriptible ? (registre, fermeture, radiation) */
async function registryCheck(siren: string): Promise<Result<{ name: string; address: string | null }>> {
  const record = await lookupCompanyRecord(siren);
  if (!record) return { ok: false, error: "Entreprise introuvable au registre des entreprises. Vérifiez le SIREN." };
  if (record.closed) return { ok: false, error: `${record.name} est fermée au registre des entreprises.` };
  const { legalStatus } = await import("@/core/lookups/legal-notices");
  const legal = await legalStatus(siren).catch(() => null);
  if (legal?.notices.some((n) => n.kind === "radiation")) return { ok: false, error: `${record.name} est radiée (annonce BODACC) : elle ne peut pas être inscrite.` };
  return { ok: true, name: record.name, address: record.address || null };
}

// =============================================================================
// 1. CANDIDATURE D'UN PARTENAIRE
// =============================================================================
export type PartnerApplication = {
  userId: string;
  email: string;
  siren: string;
  kind: PartnerKind;
  registration: string;
  fullName: string;
  role: string;
};

export async function createPartnerApplication(a: PartnerApplication): Promise<Result<{ orgId: string }>> {
  const db = createAdminClient();
  if (await alreadyMember(db, a.userId)) return { ok: false, error: "Cette adresse est déjà rattachée à un espace Sentinelle. Connectez-vous, ou utilisez une autre adresse professionnelle." };
  const { data: taken } = await db.from("organizations").select("id").eq("siren", a.siren).maybeSingle();
  if (taken) return { ok: false, error: "Cet organisme a déjà un espace Sentinelle. Demandez à son administrateur de vous inviter (Réglages > Équipe)." };
  const reg = await registryCheck(a.siren);
  if (!reg.ok) return reg;

  const now = new Date().toISOString();
  const { data: org, error } = await db
    .from("organizations")
    .insert({
      name: reg.name,
      siren: a.siren,
      address: reg.address,
      registry_verified: true,
      email_domains: [a.email.split("@")[1]],
      slug: await uniqueSlug(db, reg.name),
      kind: a.kind,
      partner_status: "pending",
      partner_registration: a.registration,
      partner_contact_role: a.role,
      partner_applied_at: now,
    })
    .select("id")
    .single();
  if (error || !org) return { ok: false, error: "Création de l'espace impossible pour le moment. Réessayez dans un instant." };

  const { error: mErr } = await db.from("organization_members").insert({
    organization_id: org.id,
    user_id: a.userId,
    full_name: a.fullName,
    email: a.email,
    job_title: a.role,
    role: "owner",
    approval_limit: 1_000_000,
  });
  if (mErr) {
    await db.from("organizations").delete().eq("id", org.id);
    return { ok: false, error: "Création de l'espace impossible pour le moment. Réessayez dans un instant." };
  }
  // Preuve de l'acceptation des conditions ; si elle manque, la console redemandera l'acceptation.
  const terms = await recordConsent({ userId: a.userId, organizationId: org.id, subject: "terms", version: TERMS_VERSION });
  await audit({ organizationId: org.id, actorUserId: a.userId, action: "partner.application_submitted", entityType: "organization", entityId: org.id, metadata: { kind: a.kind, terms_recorded: terms } });
  return { ok: true, orgId: org.id };
}

// =============================================================================
// 2. UN PARTENAIRE AGRÉÉ INSCRIT UN CLIENT
// =============================================================================
export type EnrolInput = {
  partner: { orgId: string; name: string; kind: PartnerKind; memberId: string; userId: string };
  siren: string;
  email: string;
  attestDirector: boolean;
  attestClient: boolean;
  /** Banque seulement : IBAN du compte professionnel ouvert (déjà normalisé et valide). */
  iban: string | null;
  bankName: string | null;
  /** Fournisseurs lus dans le FEC du client par le partenaire (noms et comptes auxiliaires seulement). */
  supplierSeed?: { name: string; auxNum?: string }[];
};

export async function enrolClient(i: EnrolInput): Promise<Result<{ message: string; link?: string }>> {
  const db = createAdminClient();
  const { data: me } = await db.from("organizations").select("partner_status").eq("id", i.partner.orgId).single();
  if (me?.partner_status !== "approved") return { ok: false, error: "Seuls les partenaires agréés par l'équipe Sentinelle peuvent inscrire des entreprises." };
  if (!i.attestClient || !i.attestDirector) return { ok: false, error: "Cochez les deux attestations : vous inscrivez une entreprise que vous connaissez et dont vous avez vérifié le dirigeant." };

  const { data: dup } = await db.from("partner_portfolios").select("id, status").eq("partner_org_id", i.partner.orgId).eq("siren", i.siren).in("status", ["invited", "pending", "active"]).maybeSingle();
  if (dup) return { ok: false, error: dup.status === "active" ? "Ce client est déjà dans votre portefeuille." : "Une invitation est déjà en cours pour ce client." };

  const { data: existing } = await db.from("organizations").select("id, name, kind").eq("siren", i.siren).maybeSingle();
  const attestBase = {
    partner_org_id: i.partner.orgId,
    siren: i.siren,
    email: i.email,
    attest_identity: true,
    attest_director: i.attestDirector,
    attest_client: i.attestClient,
    attest_iban_bank: i.iban ? i.bankName || i.partner.name : null,
    via: i.partner.kind === "bank" ? "bank_account_opening" : "partner",
    invited_by: i.partner.memberId,
  };

  // L'entreprise a déjà un espace : elle accepte (ou non) dans « À traiter » ; l'attestation s'applique alors.
  if (existing) {
    if (existing.kind !== "company") return { ok: false, error: "Ce SIREN est celui d'un partenaire Sentinelle, pas d'une entreprise cliente." };
    const { count } = await db.from("organization_members").select("id", { count: "exact", head: true }).eq("organization_id", existing.id).eq("is_active", true);
    if (!count) return { ok: false, error: "Cette entreprise a déjà été inscrite par un autre partenaire : son invitation est en cours." };
    await db.from("partner_portfolios").insert({ ...attestBase, company_name: existing.name, client_org_id: existing.id, status: "pending", attest_iban: i.iban });
    await db.from("org_notifications").insert({
      organization_id: existing.id,
      kind: "info",
      title: `${i.partner.name} souhaite suivre votre protection`,
      body: "Acceptez pour partager votre niveau de protection (jamais vos mails ni vos coordonnées bancaires). Son attestation sera alors appliquée à votre certification.",
      link: "/a-traiter",
    });
    await audit({ organizationId: i.partner.orgId, actorUserId: i.partner.userId, action: "partner.client_requested", metadata: { siren: i.siren } });
    return { ok: true, message: `${existing.name} a déjà un espace Sentinelle : la demande lui est envoyée, il l'acceptera dans « À traiter ».` };
  }

  const reg = await registryCheck(i.siren);
  if (!reg.ok) return reg;

  // L'entreprise est créée avec l'attestation du partenaire. Invisible (niveau 0, sans page publique) jusqu'à l'activation.
  const { data: org, error } = await db
    .from("organizations")
    .insert({
      name: reg.name,
      siren: i.siren,
      address: reg.address,
      registry_verified: true,
      representative_verified: i.attestDirector,
      representative_identity_method: "partner",
      representative_identity_at: new Date().toISOString(),
      email_domains: [i.email.split("@")[1]],
      kind: "company",
    })
    .select("id")
    .single();
  if (error || !org) return { ok: false, error: "Inscription impossible pour le moment. Réessayez dans un instant." };

  if (i.iban) {
    const iban = normalizeChannel("iban", i.iban);
    await db.from("org_channels").insert({
      organization_id: org.id, kind: "iban", value: iban, value_hash: channelHash("iban", iban),
      label: attestBase.attest_iban_bank, status: "verified", proof: "bank_letter", verified_at: new Date().toISOString(),
    });
  }

  const { token, hash } = newToken();
  const { data: row, error: pErr } = await db
    .from("partner_portfolios")
    .insert({
      ...attestBase,
      company_name: reg.name,
      client_org_id: org.id,
      status: "invited",
      token_hash: hash,
      token_expires_at: new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000).toISOString(),
      ...(i.supplierSeed?.length ? { supplier_seed: i.supplierSeed, supplier_seed_count: i.supplierSeed.length } : {}),
    } as never)
    .select("id")
    .single();
  if (pErr || !row) {
    await db.from("organizations").delete().eq("id", org.id);
    return { ok: false, error: "Inscription impossible pour le moment. Réessayez dans un instant." };
  }
  await audit({ organizationId: i.partner.orgId, actorUserId: i.partner.userId, action: "partner.client_enrolled", entityType: "partner_portfolio", entityId: row.id, metadata: { siren: i.siren, iban: !!i.iban } });

  return sendClientInvite({ to: i.email, token, partnerName: i.partner.name, partnerKind: i.partner.kind, companyName: reg.name });
}

/** Mail d'invitation au client. Si aucun prestataire n'accepte le mail, le lien est rendu au partenaire. */
async function sendClientInvite(m: { to: string; token: string; partnerName: string; partnerKind: PartnerKind; companyName: string }): Promise<Result<{ message: string; link?: string }>> {
  const path = `/rejoindre/client/${m.token}`;
  const link = `${appUrl()}${path}`;
  const K = PARTNER_KINDS[m.partnerKind];
  const sent = await sendMail({
    to: m.to,
    subject: `${m.partnerName} protège ${m.companyName} avec Sentinelle`,
    text:
      `Bonjour,\n\n${m.partnerName} (${K.label.toLowerCase()}) a inscrit ${m.companyName} sur Sentinelle, le registre de confiance des entreprises. ` +
      `C'est gratuit pour votre entreprise : Sentinelle repère les faux RIB, les faux patrons et les faux fournisseurs avant le virement.\n\n` +
      `${m.partnerName} a déjà vérifié votre entreprise : votre espace démarre certifié.\n\n` +
      `Activer votre espace (lien valable ${INVITE_TTL_DAYS} jours) : ${link}\n\n` +
      `Un clic suffit : vous confirmez que c'est bien votre entreprise, et la protection est active. Rien à remplir. ` +
      `Si vous ne connaissez pas ${m.partnerName}, ignorez ce mail.\n\nL'équipe Sentinelle`,
  });
  return sent
    ? { ok: true, message: `Invitation envoyée à ${m.to} pour ${m.companyName}.` }
    : { ok: true, message: `Le mail n'a pas pu partir. Transmettez ce lien à ${m.companyName} :`, link: path };
}

/** Renvoie l'invitation (nouveau lien, l'ancien ne marche plus). */
export async function resendClientInvite(partner: { orgId: string; name: string; kind: PartnerKind; userId: string }, rowId: string): Promise<Result<{ message: string; link?: string }>> {
  const db = createAdminClient();
  const { data: r } = await db.from("partner_portfolios").select("id, status, email, company_name, client_org_id").eq("id", rowId).eq("partner_org_id", partner.orgId).maybeSingle();
  if (!r || r.status !== "invited") return { ok: false, error: "Cette invitation ne peut plus être renvoyée." };
  if (!r.client_org_id || !r.email) {
    // Invitation antérieure à la V1 (sans entreprise créée) : on la retire, le partenaire inscrit à nouveau le client
    await db.from("partner_portfolios").update({ status: "revoked", token_hash: null }).eq("id", r.id);
    return { ok: false, error: "Ancienne invitation retirée : inscrivez à nouveau ce client avec le formulaire." };
  }
  const { token, hash } = newToken();
  await db.from("partner_portfolios").update({ token_hash: hash, token_expires_at: new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000).toISOString() }).eq("id", r.id);
  await audit({ organizationId: partner.orgId, actorUserId: partner.userId, action: "partner.client_invite_resent", entityType: "partner_portfolio", entityId: r.id });
  return sendClientInvite({ to: r.email, token, partnerName: partner.name, partnerKind: partner.kind, companyName: r.company_name });
}

// =============================================================================
// 3. LE CLIENT ACTIVE SON ESPACE
// =============================================================================
export type ClientInvitation = {
  id: string;
  orgId: string;
  companyName: string;
  siren: string | null;
  email: string;
  partnerName: string;
  partnerKind: PartnerKind;
  attestDirector: boolean;
  attestClient: boolean;
  iban: string | null;
};

/** Invitation reçue par lien : ce qui est montré au client avant l'activation (rien de plus). */
export async function clientInvitation(token: string): Promise<ClientInvitation | "expired" | null> {
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(token)) return null;
  const db = createAdminClient();
  const { data: r } = await db
    .from("partner_portfolios")
    .select("id, status, company_name, siren, email, partner_org_id, client_org_id, attest_director, attest_client, token_expires_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!r || r.status !== "invited" || !r.client_org_id || !r.email) return null;
  if (r.token_expires_at && new Date(r.token_expires_at).getTime() < Date.now()) return "expired";
  const [{ data: p }, { data: ch }] = await Promise.all([
    db.from("organizations").select("name, kind").eq("id", r.partner_org_id).single(),
    db.from("org_channels").select("value").eq("organization_id", r.client_org_id).eq("kind", "iban").eq("status", "verified").limit(1).maybeSingle(),
  ]);
  return {
    id: r.id,
    orgId: r.client_org_id,
    companyName: r.company_name,
    siren: r.siren,
    email: r.email,
    partnerName: p?.name ?? "Votre partenaire",
    partnerKind: (p?.kind ?? "accountant") as PartnerKind,
    attestDirector: r.attest_director,
    attestClient: r.attest_client,
    iban: ch?.value ? maskIban(ch.value) : null,
  };
}

export async function activateClientEnrolment(input: {
  token: string;
  user: { id: string; email: string };
  /** Nom affiché ; à défaut prénom + nom. Activation en trois gestes : déduit de l'adresse, modifiable ensuite. */
  fullName?: string;
  firstName?: string;
  lastName?: string;
  jobTitle?: string | null;
}): Promise<Result<{ orgId: string; portfolioId: string }>> {
  const inv = await clientInvitation(input.token);
  if (inv === "expired") return { ok: false, error: "Ce lien a expiré. Demandez à votre partenaire de vous renvoyer une invitation." };
  if (!inv) return { ok: false, error: "Cette invitation n'est plus valable." };
  if (inv.email.toLowerCase() !== input.user.email.toLowerCase()) return { ok: false, error: "Cette invitation est destinée à une autre adresse." };
  const db = createAdminClient();
  if (await alreadyMember(db, input.user.id)) return { ok: false, error: "Cette adresse est déjà rattachée à un espace Sentinelle." };

  // Le lien ne sert qu'une fois : on le « consomme » d'abord (deux clics simultanés → un seul gagne)
  const { data: claimed } = await db
    .from("partner_portfolios")
    .update({ status: "active", responded_at: new Date().toISOString(), token_hash: null })
    .eq("id", inv.id)
    .eq("status", "invited")
    .select("id, attest_director");
  if (!claimed?.length) return { ok: false, error: "Cette invitation a déjà été utilisée." };

  const now = new Date().toISOString();
  const fullName = (input.fullName ?? `${input.firstName ?? ""} ${input.lastName ?? ""}`).trim() || "Dirigeant";
  const { error } = await db.from("organization_members").insert({
    organization_id: inv.orgId,
    user_id: input.user.id,
    full_name: fullName,
    email: inv.email,
    job_title: input.jobTitle ?? null,
    role: "owner",
    approval_limit: 1_000_000,
    // L'attestation du partenaire remplace les autres preuves : identité et lien avec l'entreprise
    ...(claimed[0].attest_director ? { identity_method: "partner", identity_verified_at: now, org_link_method: "partner", org_link_verified_at: now } : {}),
  });
  if (error) {
    await db.from("partner_portfolios").update({ status: "invited", token_hash: hashToken(input.token) }).eq("id", inv.id);
    return { ok: false, error: "Activation impossible pour le moment. Réessayez dans un instant." };
  }

  await db.from("organizations").update({ slug: await uniqueSlug(db, inv.companyName) }).eq("id", inv.orgId).is("slug", null);
  const [terms, partner] = await Promise.all([
    recordConsent({ userId: input.user.id, organizationId: inv.orgId, subject: "terms", version: TERMS_VERSION }),
    recordConsent({ userId: input.user.id, organizationId: inv.orgId, subject: "partner_access", version: PARTNER_CONSENT_VERSION, partnerPortfolioId: inv.id }),
  ]);
  const level = await recomputeLevel(inv.orgId);
  await audit({ organizationId: inv.orgId, actorUserId: input.user.id, action: "account.activated_via_partner", entityType: "partner_portfolio", entityId: inv.id, metadata: { level, terms_recorded: terms, partner_consent_recorded: partner } });

  const { data: row } = await db.from("partner_portfolios").select("partner_org_id").eq("id", inv.id).single();
  if (row) {
    await db.from("org_notifications").insert({
      organization_id: row.partner_org_id,
      kind: "info",
      title: `${inv.companyName} a activé son espace`,
      body: "Votre client est protégé. Vous voyez désormais son niveau de protection dans votre portefeuille.",
      link: "/portefeuille",
    });
  }
  return { ok: true, orgId: inv.orgId, portfolioId: inv.id };
}
