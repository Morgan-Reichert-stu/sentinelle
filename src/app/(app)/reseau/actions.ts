"use server";

import { resolveTxt } from "node:dns/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { consumeApproval } from "@/core/auth/approvals";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { channelHash, hashToken, isValidSiren, newCode, newToken, normalizeChannel, normalizeSiren, slugify } from "@/core/network/identity";
import { isLimited } from "@/core/security/rate-limit";
import { lookupCompanyRecord } from "@/core/directory/directory";
import { recomputeLevel } from "@/core/network/registry";
import { env } from "@/lib/env";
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

  // Démo publique : seules les entreprises fictives peuvent être revendiquées (les preuves y sont simulées ;
  // une vraie entreprise ne doit jamais y apparaître « vérifiée »).
  const { isDemoSiren } = await import("@/core/network/trust-rules");
  if (env.DEMO_MODE && !isDemoSiren(siren)) {
    return { error: "Version de démonstration : utilisez une des entreprises fictives proposées (ex. 904123577, 881234561 ou 793456120)." };
  }
  const entry = await lookupCompanyRecord(siren);
  // Hors démo, un SIREN absent du registre n'est jamais « vérifié »
  if (!entry && !env.DEMO_MODE) return { error: "SIREN introuvable au registre des entreprises. Vérifiez le numéro." };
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
  await audit({ organizationId: org.id, actorUserId: session.userId, action: "network.identity_verified", metadata: { siren, found: !!entry } });
  if (level === 0) return done("SIREN enregistré. Pour atteindre le niveau 1, prouvez votre lien avec l'entreprise (vérification du compte, étape 5).");
  return done(entry ? `Entreprise trouvée au registre : ${entry.name} (${entry.legalForm}).` : "SIREN valide. (Mode démo : registre non consulté pour ce numéro.)");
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
  // Démo : preuve simulée seulement pour les entreprises fictives du registre de démo (jamais pour un vrai SIREN)
  const simulable = env.DEMO_MODE && (await isDemoCompany(session.organization.id));
  if (!found && !simulable) return { error: "Enregistrement TXT introuvable. La propagation DNS peut prendre quelques minutes." };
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
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.domain_verified", metadata: { domain: ch.value, simulated: !found } });
  return done(found ? `Domaine ${ch.value} certifié.` : `Domaine ${ch.value} certifié (vérification DNS simulée en mode démo).`);
}

async function isDemoCompany(orgId: string) {
  const { data } = await createAdminClient().from("organizations").select("siren").eq("id", orgId).single();
  const { isDemoSiren } = await import("@/core/network/trust-rules");
  return isDemoSiren(data?.siren);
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
  return done("IBAN ajouté : connectez votre banque pour prouver que le compte vous appartient.");
}

export async function verifyIbanWithBank(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const id = z.uuid().parse(form.get("channelId"));
  const db = createAdminClient();
  const { data: ch } = await db.from("org_channels").select("*").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!ch || ch.kind !== "iban") return { error: "IBAN introuvable." };
  // Connexion bancaire (DSP2) : la banque renvoie le titulaire, comparé à la raison sociale du registre
  const { data: org } = await db.from("organizations").select("name").eq("id", session.organization.id).single();
  const { verifyAccountHolder } = await import("@/core/providers/bank-account");
  const r = await verifyAccountHolder({ iban: ch.value, legalName: org?.name ?? session.organization.name });
  if (r.status === "unavailable") return { error: r.reason };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: r.status === "match" ? "network.iban_verified" : "network.iban_holder_mismatch", metadata: { result: r.status, provider: r.provider, simulated: r.simulated } });
  if (r.status === "mismatch") return { error: `La banque indique un autre titulaire (« ${r.holder} »). Ce compte ne peut pas être certifié au nom de ${org?.name}.` };
  if (r.status === "close") return { error: `Titulaire proche mais différent (« ${r.holder} ») : vérification manuelle nécessaire avant certification.` };
  await db.from("org_channels").update({ status: "verified", proof: "open_banking", verified_at: new Date().toISOString() }).eq("id", id);
  await recomputeLevel(session.organization.id);
  if (!r.simulated) return done(`Compte confirmé par la banque : titulaire « ${r.holder} ».`);
  return done("Compte confirmé par la banque : vous en êtes bien titulaire. (Connexion bancaire simulée en mode démo.)");
}

// =============================================================================
// Étape 4 : contacts de confiance (code par SMS)
// =============================================================================
export async function addContact(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const role = String(form.get("role") ?? "").trim().slice(0, 60);
  const phone = String(form.get("phone") ?? "").trim();
  if (name.length < 2 || !/^[+\d][\d\s.]{8,}$/.test(phone)) return { error: "Indiquez un nom et un numéro de téléphone valide." };
  const code = newCode();
  const { error } = await createAdminClient().from("org_channels").insert({
    organization_id: session.organization.id,
    kind: "contact",
    value: phone,
    value_hash: channelHash("contact", phone),
    contact_name: name,
    label: role || null,
    // Démo : le code est affiché à l'écran (SMS simulé). Hors démo, seule son empreinte est gardée.
    challenge: env.DEMO_MODE ? code : `sha256:${hashToken(code)}`,
  });
  if (error) return { error: "Ce numéro est déjà déclaré." };
  return done(`Un code a été envoyé par SMS au ${phone}.`);
}

export async function verifyContact(_: StepState, form: FormData): Promise<StepState> {
  const session = await requirePermission("network.manage");
  const id = z.uuid().parse(form.get("channelId"));
  const code = String(form.get("code") ?? "").trim();
  const db = createAdminClient();
  const { data: ch } = await db.from("org_channels").select("*").eq("id", id).eq("organization_id", session.organization.id).single();
  if (!ch || ch.kind !== "contact") return { error: "Contact introuvable." };
  if (ch.status === "verified") return done(`Numéro de ${ch.contact_name} déjà vérifié.`);
  const expected = ch.challenge ?? "";
  const ok = /^\d{6}$/.test(code) && (expected.startsWith("sha256:") ? expected === `sha256:${hashToken(code)}` : expected === code);
  if (!ok) {
    // 5 essais au plus par contact : ensuite le code est annulé, il faut supprimer et redéclarer le numéro
    if (await isLimited("contactCodeChannel", ch.id)) {
      await db.from("org_channels").update({ challenge: null }).eq("id", id);
      return { error: "Trop d'essais : ce code est annulé. Redéclarez le numéro pour recevoir un nouveau code." };
    }
    return { error: "Code incorrect." };
  }
  await db.from("org_channels").update({ status: "verified", proof: "sms_code", verified_at: new Date().toISOString(), challenge: null }).eq("id", id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.contact_verified" });
  return done(`Numéro de ${ch.contact_name} vérifié.`);
}

// =============================================================================
// Étape 5 : dirigeant (correspondance avec le registre)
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
  // Démo : entreprise réelle sans dirigeant personne physique publié → déclaratif, étiqueté
  if (!found && !(env.DEMO_MODE && !reg.list.length)) {
    return { error: `« ${fullName} » ne figure pas parmi les dirigeants inscrits au Registre national des entreprises pour ce SIREN.` };
  }
  await db.from("organizations").update({
    representative_name: found?.name && reg.source === "demo" ? found.name : fullName,
    representative_registry_match: !!found,
    representative_role: found?.role ?? null,
  }).eq("id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.representative_registry", metadata: { match: !!found, source: reg.source } });
  return done(found ? `${fullName} est bien inscrit au registre (${found.role ?? "dirigeant"}). Dernière étape : prouver son identité.` : "Dirigeant déclaré (démo : aucun dirigeant publié pour ce SIREN). Dernière étape : prouver son identité.");
}

const METHOD_LABEL = { digital_id: "identité numérique certifiée", id_document: "pièce d'identité et selfie", partner: "attestation d'un partenaire agréé" } as const;

/** Preuve d'identité de la personne (parcours simulés en démo ; seul le résultat est conservé). */
export async function proveIdentity(method: keyof typeof METHOD_LABEL): Promise<StepState> {
  const session = await requirePermission("network.manage");
  if (!(method in METHOD_LABEL)) return { error: "Méthode inconnue." };
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("representative_name, representative_registry_match").eq("id", session.organization.id).single();
  if (!org?.representative_name) return { error: "Indiquez d'abord le dirigeant." };
  if (method === "partner") {
    const { data: att } = await db.from("partner_portfolios").select("id").eq("client_org_id", session.organization.id).eq("status", "active").eq("attest_identity", true).limit(1).maybeSingle();
    if (!att) return { error: "Aucun cabinet ni aucune banque n'a encore attesté votre identité." };
  } else if (!env.DEMO_MODE) {
    return { error: "Vérification d'identité non configurée." };
  } else if (!(await isDemoCompany(session.organization.id))) {
    // Démo : parcours simulé réservé aux entreprises fictives
    return { error: "Version de démonstration : la vérification simulée n'est possible que pour les entreprises fictives." };
  }
  await db.from("organizations").update({ representative_identity_method: method, representative_identity_at: new Date().toISOString(), representative_verified: true }).eq("id", session.organization.id);
  await recomputeLevel(session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.representative_verified", metadata: { method, simulated: method !== "partner" } });
  revalidatePath("/reseau/certification");
  return done(`Identité de ${org.representative_name} prouvée par ${METHOD_LABEL[method]}.`);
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
  // Production : envoi par mail. Démo : le lien est affiché pour être ouvert en navigation privée.
  return { ok: `Invitation envoyée à ${parsed.data.email}.`, link: `/rejoindre/${token}` };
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
