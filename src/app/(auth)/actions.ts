"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { FREE_EMAIL_PROVIDERS } from "@/ai/tools/lib/strings";
import { isLimited, limitByIp, TOO_MANY } from "@/core/security/rate-limit";
import { CAPTCHA_ERROR, verifyCaptcha } from "@/core/security/turnstile";
import { assessHuman } from "@/core/security/humanity";
import { recordLogin } from "@/core/security/devices";
import { safeNext } from "@/lib/safe-next";

export type FormState = { error?: string } | undefined;
/** Erreur rattachée à un champ et à son étape : le formulaire y revient et met le champ en évidence. */
export type SignupState = { error?: string; field?: string; step?: number } | undefined;
export type CodeState = { error?: string; step?: "code"; email?: string; info?: string } | undefined;

/** Adresse professionnelle uniquement : les messageries grand public sont refusées. */
function proEmailError(email: string) {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  // Instance réelle : les domaines réservés aux tests (.test, .example…) ne reçoivent pas de mail
  if (process.env.DEMO_MODE !== "true" && /\.(test|example|invalid|localhost|local)$/.test(domain)) return "Cette adresse n'est pas une vraie adresse : utilisez celle de votre entreprise.";
  return FREE_EMAIL_PROVIDERS.has(domain)
    ? `${domain} est une messagerie personnelle. Utilisez l'adresse de votre entreprise (ex. prenom@votre-entreprise.fr).`
    : null;
}
const proEmail = z.email("Adresse email invalide").transform((e) => e.trim().toLowerCase()).refine((e) => !proEmailError(e), { error: (i) => proEmailError(String(i.input)) ?? "Adresse invalide" });

const loginSchema = z.object({
  email: z.email("Adresse email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
  next: z.string().optional(),
});


/** Après une connexion réussie : double authentification activée → code de l'application d'abord. */
function afterLogin(user: { factors?: { status: string }[] | null } | null, next?: string): never {
  const target = safeNext(next);
  if (user?.factors?.some((f) => f.status === "verified")) redirect(`/login/2fa?next=${encodeURIComponent(target)}`);
  redirect(target);
}


/**
 * DÉMO UNIQUEMENT — raccourcis de connexion : taper « demo », « trr », « cabinet » ou
 * « banque » à la place de l'adresse connecte au compte de démonstration correspondant.
 * Inactif hors DEMO_MODE (renvoie null).
 */
const DEMO_SHORTCUTS: Record<string, string> = { demo: "nova", "demo 1": "nova", demo1: "nova", nova: "nova", "demo 2": "nova2", demo2: "nova2", sophie: "nova2", trr: "trr", partenaire: "trr", cabinet: "cabinet", comptable: "cabinet", banque: "banque" };
async function demoShortcut(raw: FormDataEntryValue | null, next?: string) {
  const { env } = await import("@/lib/env");
  const key = DEMO_SHORTCUTS[String(raw ?? "").trim().toLowerCase().replace(/\s+/g, " ")];
  if (!env.DEMO_MODE || !key) return null;
  const { DEMO_ACCOUNTS, DEMO_PASSWORD } = await import("@/core/demo/accounts");
  const account = DEMO_ACCOUNTS.find((a) => a.key === key);
  if (!account) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: account.email, password: DEMO_PASSWORD });
  if (error) return { error: "Compte de démo introuvable : relancez `pnpm seed`." };
  await recordLogin(data.user, data.session?.access_token);
  afterLogin(data.user, next);
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const shortcut = await demoShortcut(formData.get("email"), String(formData.get("next") ?? "/"));
  if (shortcut) return shortcut;
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!(await verifyCaptcha(formData.get("cf-turnstile-response")))) return { error: CAPTCHA_ERROR };
  // Contre la recherche de mots de passe : limite par réseau ET par compte visé
  if ((await limitByIp("passwordIp")) || (await isLimited("passwordEmail", parsed.data.email))) return { error: TOO_MANY };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  // Message volontairement générique : ne révèle pas si le compte existe.
  if (error || !data.user) return { error: "Email ou mot de passe incorrect." };
  await recordLogin(data.user, data.session?.access_token);
  afterLogin(data.user, parsed.data.next);
}

// =============================================================================
// Connexion par code à 6 chiffres envoyé sur l'adresse professionnelle
// =============================================================================
export async function requestLoginCode(_: CodeState, formData: FormData): Promise<CodeState> {
  const shortcut = await demoShortcut(formData.get("email"), String(formData.get("next") ?? "/"));
  if (shortcut) return shortcut;
  const parsed = proEmail.safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Robot détecté au rythme : même réponse qu'un succès, mais aucun mail n'est envoyé.
  if ((await assessHuman(formData, "login-code")).bot) return { step: "code", email: parsed.data };
  if (!(await verifyCaptcha(formData.get("cf-turnstile-response")))) return { error: CAPTCHA_ERROR };
  if ((await limitByIp("loginCodeIp")) || (await isLimited("loginCodeEmail", parsed.data))) return { error: TOO_MANY };
  const supabase = await createClient();
  // Connexion seulement : pas de création de compte par ce chemin.
  // Réponse identique que le compte existe ou non (pas d'énumération des adresses).
  await supabase.auth.signInWithOtp({ email: parsed.data, options: { shouldCreateUser: false } });
  return {
    step: "code",
    email: parsed.data,
    info: process.env.DEMO_MODE === "true" ? "Mode démo : le mail arrive dans la boîte de test locale (http://localhost:54324)." : undefined,
  };
}

const codeSchema = z.object({
  email: proEmail,
  code: z.string().trim().regex(/^\d{6}$/, "Le code contient 6 chiffres."),
  next: z.string().optional(),
});

export async function verifyLoginCode(_: CodeState, formData: FormData): Promise<CodeState> {
  const parsed = codeSchema.safeParse(Object.fromEntries(formData));
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { step: "code", email, error: parsed.error.issues[0].message };
  if (await limitByIp("loginVerifyIp")) return { step: "code", email, error: TOO_MANY };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.code, type: "email" });
  if (error || !data.user) return { step: "code", email, error: "Code incorrect ou expiré. Vérifiez le dernier mail reçu, ou demandez un nouveau code." };
  await recordLogin(data.user, data.session?.access_token);
  afterLogin(data.user, parsed.data.next);
}

const NAME_RE = /^[\p{L}][\p{L}' -]*$/u;
/** Champ → étape du formulaire, pour y revenir en cas d'erreur. */
const FIELD_STEP: Record<string, number> = { siren: 0, companyName: 0, address: 0, firstName: 1, lastName: 1, jobTitle: 1, claim: 1, mandateName: 1, mandateEmail: 1, email: 1, code: 2, honor: 2, consent: 2 };
function fieldError(issue: z.core.$ZodIssue): SignupState {
  const field = String(issue.path[0] ?? "");
  return { error: issue.message, field, step: FIELD_STEP[field] };
}

const signupSchema = z.object({
  siren: z.string().trim().optional(),
  address: z.string().trim().max(200).optional(),
  companyName: z.string().trim().min(2, "Indiquez le nom de l'entreprise").max(200),
  firstName: z.string().trim().min(1, "Indiquez votre prénom.").max(60).regex(NAME_RE, "Le prénom ne doit contenir que des lettres."),
  lastName: z.string().trim().min(1, "Indiquez votre nom.").max(60).regex(NAME_RE, "Le nom ne doit contenir que des lettres."),
  jobTitle: z.string().trim().min(2, "Indiquez votre fonction.").max(120),
  claim: z.enum(["representative", "mandated"], { error: "Dites-nous si vous êtes le représentant légal." }),
  mandateName: z.string().trim().max(120).optional(),
  mandateEmail: z.string().trim().max(200).optional(),
  email: proEmail,
  code: z.string().trim().regex(/^\d{6}$/, "Saisissez le code à 6 chiffres reçu par mail."),
  honor: z.literal("on", { error: "Confirmez sur l'honneur être habilité(e) à inscrire l'entreprise." }),
  consent: z.literal("on", { error: "Acceptez les conditions d'utilisation pour continuer." }),
  invite: z.string().trim().optional(),
  partner: z.string().trim().optional(),
  // Accord donné au partenaire (cabinet, assureur, banque) : distinct des conditions, facultatif
  partnerConsent: z.literal("on").optional(),
  kind: z.enum(["company", "accountant", "insurer", "bank"]).default("company"),
});

export type CompanyLookup =
  | { status: "found"; siren: string; name: string; legalForm: string; address: string; activity: string; createdOn: string; representatives: string[]; fromSirene: boolean; legal: { severity: string; summary: string | null; struckOff: boolean } | null }
  | { status: "unknown"; siren: string }
  | { status: "taken"; siren: string }
  | { status: "invalid"; error: string };

/** Étape 1 de l'inscription : on retrouve l'entreprise par son SIREN (registre public). */
export async function lookupCompany(rawSiren: string): Promise<CompanyLookup> {
  const { isValidSiren, normalizeSiren } = await import("@/core/network/identity");
  const { lookupCompanyRecord } = await import("@/core/directory/directory");
  const siren = normalizeSiren(rawSiren);
  if (!isValidSiren(siren)) return { status: "invalid", error: "Ce SIREN n'est pas valide : 9 chiffres, avec une clé de contrôle correcte." };
  if (await limitByIp("companyLookupIp")) return { status: "invalid", error: TOO_MANY };
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const { data: taken } = await createAdminClient().from("organizations").select("id").eq("siren", siren).maybeSingle();
  if (taken) return { status: "taken", siren };
  const e = await lookupCompanyRecord(siren);
  if (!e) return { status: "unknown", siren };
  if (e.closed) return { status: "invalid", error: `${e.name} est fermée au registre des entreprises : elle ne peut pas ouvrir d'espace.` };
  const { source: _source, closed: _closed, ...entry } = e;
  // Annonces légales (BODACC) : une entreprise radiée ne peut pas ouvrir d'espace ; une procédure est signalée
  const { legalStatus } = await import("@/core/lookups/legal-notices");
  const ls = await legalStatus(siren).catch(() => null);
  const legal = ls && ls.severity !== "none" ? { severity: ls.severity, summary: ls.summary, struckOff: ls.notices.some((n) => n.kind === "radiation") } : null;
  return { status: "found", ...entry, fromSirene: e.source === "sirene", legal };
}

/**
 * Inscription, étape 3 : on prouve l'adresse mail par un code à 6 chiffres (pas de mot de passe à créer).
 * Le compte n'est vraiment ouvert qu'une fois le code saisi (signup ci-dessous).
 */
export type SignupCodeState = { error?: string; sent?: boolean; sentAt?: number; retryIn?: number } | undefined;
const sendCodeSchema = signupSchema.pick({ email: true, firstName: true, lastName: true, siren: true });

/** Traduit les erreurs d'envoi de Supabase en consignes claires. */
function sendError(e: { status?: number; code?: string; message?: string }): SignupCodeState {
  const wait = Number(/(\d+)\s*seconds?/.exec(e.message ?? "")?.[1] ?? 60);
  if (e.status === 429 || e.code === "over_email_send_rate_limit" || e.code === "over_request_rate_limit")
    return { error: `Un code vient déjà d'être envoyé. Patientez ${wait} secondes avant d'en demander un autre.`, retryIn: wait };
  if (e.code === "email_address_invalid") return { error: "Cette adresse ne peut pas recevoir de mail. Vérifiez-la, ou utilisez une autre adresse professionnelle." };
  return { error: "Envoi du code impossible pour l'instant. Réessayez dans une minute ; si cela persiste, vérifiez l'adresse." };
}

export async function sendSignupCode(_: SignupCodeState, formData: FormData): Promise<SignupCodeState> {
  const parsed = sendCodeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!(await verifyCaptcha(formData.get("cf-turnstile-response")))) return { error: CAPTCHA_ERROR };
  if ((await limitByIp("signupCodeIp")) || (await isLimited("loginCodeEmail", parsed.data.email))) return { error: TOO_MANY, retryIn: 600 };
  if (parsed.data.siren) {
    const c = await lookupCompany(parsed.data.siren);
    if (c.status === "invalid") return { error: c.error };
    if (c.status === "taken") return { error: "Cette entreprise a déjà un espace Sentinelle : demandez une invitation à son administrateur." };
  }
  const supabase = await createClient();
  const full_name = `${parsed.data.firstName} ${parsed.data.lastName}`;
  const { error } = await supabase.auth.signInWithOtp({ email: parsed.data.email, options: { shouldCreateUser: true, data: { full_name } } });
  if (error) return sendError(error);
  return { sent: true, sentAt: Date.now() };
}

/**
 * Étape 2 : la personne a-t-elle le droit d'inscrire l'entreprise ?
 *  - représentant légal : son nom est comparé EN DIRECT aux dirigeants du Registre national des entreprises ;
 *  - mandaté(e) : on vérifie que la personne qui délègue est bien dirigeante ;
 *  - l'adresse mail : domaine récent (RDAP) = indice d'usurpation.
 * On ne renvoie jamais la liste des dirigeants (seulement « trouvé » ou non) : rien n'est conservé.
 */
export type PersonCheck = {
  registry: { status: "match"; role: string | null } | { status: "nomatch" } | { status: "unavailable" } | { status: "skipped" };
  domain: { days: number; label: string; recent: boolean; simulated: boolean } | null;
  signals: { kind: string; text: string }[];
};

async function personCheck(input: { siren?: string; firstName: string; lastName: string; claim: "representative" | "mandated"; mandateName?: string; email: string }): Promise<PersonCheck> {
  const { registryRepresentatives, matchRepresentative } = await import("@/core/lookups/representatives");
  const { domainAge, ageLabel } = await import("@/core/lookups/domain-age");
  const who = input.claim === "representative" ? `${input.firstName} ${input.lastName}` : (input.mandateName ?? "");
  const signals: PersonCheck["signals"] = [];

  let registry: PersonCheck["registry"] = { status: "skipped" };
  if (input.siren && /^\d{9}$/.test(input.siren) && who.trim().length >= 3) {
    const reg = await registryRepresentatives(input.siren).catch(() => null);
    if (!reg) registry = { status: "unavailable" };
    else {
      const m = matchRepresentative(who, reg.list);
      registry = m ? { status: "match", role: m.role } : { status: "nomatch" };
      if (!m) signals.push({ kind: "registry_nomatch", text: input.claim === "representative" ? "Nom absent des dirigeants inscrits au registre." : "Le dirigeant indiqué ne figure pas au registre." });
    }
  }

  const host = input.email.split("@")[1] ?? "";
  const age = await domainAge(host).catch(() => null);
  const domain = age ? { days: age.days, label: ageLabel(age.days), recent: age.days < 90, simulated: age.simulated } : null;
  if (domain?.recent) signals.push({ kind: "recent_domain", text: `Domaine ${host} créé ${domain.label}.` });
  return { registry, domain, signals };
}

const personSchema = signupSchema.pick({ siren: true, firstName: true, lastName: true, claim: true, mandateName: true, mandateEmail: true, email: true });
export async function checkSignupPerson(input: Record<string, string>): Promise<{ error?: string; field?: string; check?: PersonCheck }> {
  if (await limitByIp("personCheckIp")) return { error: TOO_MANY };
  const parsed = personSchema.safeParse(input);
  if (!parsed.success) { const f = fieldError(parsed.error.issues[0]); return { error: f?.error, field: f?.field }; }
  const d = parsed.data;
  if (d.claim === "mandated") {
    if (!d.mandateName || d.mandateName.length < 3) return { error: "Indiquez le nom du dirigeant qui vous confie l'inscription.", field: "mandateName" };
    const m = proEmail.safeParse(d.mandateEmail ?? "");
    if (!m.success) return { error: `Adresse du dirigeant : ${m.error.issues[0].message}`, field: "mandateEmail" };
    if (m.data === d.email) return { error: "L'adresse du dirigeant doit être différente de la vôtre.", field: "mandateEmail" };
  }
  return { check: await personCheck({ ...d, siren: d.siren?.replace(/\s/g, "") }) };
}

/** L'entreprise a déjà un espace : on prévient ses administrateurs (sans rien révéler au demandeur). */
export async function requestToJoin(siren: string, fullName: string, email: string): Promise<{ ok?: string; error?: string }> {
  const parsed = z.object({ siren: z.string().regex(/^\d{9}$/), fullName: z.string().trim().min(2).max(120), email: proEmail }).safeParse({ siren, fullName, email });
  if (!parsed.success) return { error: "Indiquez d'abord votre nom et votre adresse professionnelle." };
  if (await limitByIp("joinRequestIp")) return { error: TOO_MANY };
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const db = createAdminClient();
  const { data: org } = await db.from("organizations").select("id").eq("siren", parsed.data.siren).maybeSingle();
  if (org) {
    await db.from("org_notifications").insert({
      organization_id: org.id,
      kind: "info",
      title: `${parsed.data.fullName} demande à rejoindre votre espace`,
      body: `Adresse indiquée : ${parsed.data.email}. Si vous la connaissez, invitez-la depuis Réglages > Équipe. Sinon, ignorez cette demande : il peut s'agir d'une tentative d'usurpation.`,
      link: "/settings/equipe",
    });
  }
  return { ok: "Demande transmise aux administrateurs de l'espace. Ils vous inviteront s'ils vous connaissent." };
}

export async function signup(_: SignupState, formData: FormData): Promise<SignupState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fieldError(parsed.error.issues[0]);
  if (await limitByIp("signupIp")) return { error: TOO_MANY };
  const { firstName, lastName, companyName, jobTitle, email, code, siren, invite, partner, partnerConsent, kind, address, claim, mandateName, mandateEmail } = parsed.data;
  const fullName = `${firstName} ${lastName}`;
  if (claim === "mandated" && (!mandateName || !mandateEmail)) return { error: "Indiquez le nom et l'adresse du dirigeant qui vous confie l'inscription.", field: "mandateName", step: 1 };

  // Une entreprise = une page : on vérifie le SIREN avant de créer le compte
  let company: CompanyLookup | null = null;
  if (siren) {
    company = await lookupCompany(siren);
    if (company.status === "invalid") return { error: company.error, field: "siren", step: 0 };
    if (company.status === "taken") return { error: "Cette entreprise a déjà un espace Sentinelle. Demandez une invitation à son administrateur, ou contactez-nous si vous pensez qu'il s'agit d'une usurpation.", field: "siren", step: 0 };
    if (company.status === "found" && company.legal?.struckOff) return { error: "Cette entreprise est radiée du registre : elle ne peut pas ouvrir d'espace.", field: "siren", step: 0 };
  }

  const supabase = await createClient();
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();
  // Reprise après une erreur : le code a déjà été utilisé et la session est ouverte pour CETTE adresse
  const { data: current } = await supabase.auth.getUser();
  let user = current.user && current.user.email?.toLowerCase() === email ? current.user : null;
  if (!user) {
    // Le code prouve que la personne reçoit bien les mails à cette adresse
    const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error || !data.session || !data.user) {
      // Supabase ne distingue pas un code faux d'un code expiré : on donne les deux pistes
      return { error: "Code incorrect ou expiré. Vérifiez le dernier mail reçu (les anciens codes ne marchent plus), ou cliquez sur « Renvoyer le code ».", field: "code", step: 2 };
    }
    user = data.user;
    // Premier appareil du compte : enregistré sans alerte
    await recordLogin(data.user, data.session.access_token, { silent: true });
  }
  // Déjà rattaché à une entreprise (double clic, retour arrière) : on reprend la vérification
  const { data: already } = await admin.from("organization_members").select("id").eq("user_id", user.id).limit(1).maybeSingle();
  if (already) redirect("/inscription/verification");

  // Droit d'inscrire l'entreprise : revérifié ici (on ne se fie pas au navigateur)
  const check = await personCheck({ siren: company?.siren, firstName, lastName, claim, mandateName, email });

  const { data: orgId, error: orgError } = await supabase.rpc("create_organization", {
    org_name: company?.status === "found" ? company.name : companyName,
    owner_name: fullName,
  });
  if (orgError || !orgId) return { error: "Création de l'espace impossible pour le moment. Réessayez dans un instant : vos informations sont conservées." };

  const { slugify } = await import("@/core/network/identity");
  const { recomputeLevel } = await import("@/core/network/registry");
  const { audit } = await import("@/core/audit/log");
  const now = new Date().toISOString();
  const registryOk = claim === "representative" && check.registry.status === "match";
  await admin
    .from("organization_members")
    .update({
      job_title: jobTitle,
      signup_claim: claim,
      mandate_name: claim === "mandated" ? mandateName : null,
      mandate_email: claim === "mandated" ? mandateEmail?.toLowerCase() : null,
      honor_statement_at: now,
      signup_signals: check.signals,
      // Représentant légal retrouvé au registre : le lien avec l'entreprise est déjà prouvé (étape 5)
      ...(registryOk ? { org_link_method: "registry", org_link_verified_at: now } : {}),
    })
    .eq("organization_id", orgId)
    .eq("user_id", user.id);
  // Preuve de l'acceptation des conditions : qui, quelle version, quand (table consent_records, migration 0026)
  const { TERMS_VERSION } = await import("@/app/conditions/version");
  const { recordConsent } = await import("@/app/conditions/acceptance");
  // Deux essais. Si la preuve manque encore, le compte reste « à régulariser » :
  // needsTermsAcceptance() le renverra vers /conditions/accepter (aucune acceptation supposée).
  const termsRecorded = await recordConsent({ userId: user.id, organizationId: orgId, subject: "terms", version: TERMS_VERSION });
  await audit({ organizationId: orgId, actorUserId: user.id, action: "account.signup", metadata: { claim, registry: check.registry.status, signals: check.signals.map((x) => x.kind), terms_version: TERMS_VERSION, terms_recorded: termsRecorded } });
  // Partenaire (cabinet, assureur, banque) : habilitation à faire vérifier avant d'équiper des clients
  const isPartnerOrg = kind !== "company" && !invite && !partner;
  if (isPartnerOrg) await admin.from("organizations").update({ kind, partner_status: "none" }).eq("id", orgId);
  if (company) {
    const found = company.status === "found" ? company : null;
    await admin
      .from("organizations")
      .update({
        siren: company.siren,
        registry_verified: !!found,
        address: found?.address ?? (address || null),
        slug: slugify(found?.name ?? companyName) || null,
        ...(registryOk ? { representative_name: fullName, representative_registry_match: true, representative_role: check.registry.status === "match" ? check.registry.role : null } : {}),
      })
      .eq("id", orgId);
    await recomputeLevel(orgId);
  }

  // Invitation au Réseau Sentinelle : relation avec l'invitant
  if (invite) {
    const { acceptInvitation } = await import("@/core/network/invitations");
    try {
      await acceptInvitation(invite, orgId, user.id);
    } catch {
      // L'entreprise est créée ; l'invitation (expirée ?) n'a simplement pas pu être liée.
    }
  }
  // Équipé par un partenaire agréé (cabinet, assureur, banque) : lien actif, attestation appliquée
  if (partner) {
    const { hashToken } = await import("@/core/network/identity");
    const { activatePortfolio } = await import("@/core/partners/portfolio");
    const { data: row } = await admin.from("partner_portfolios").select("id, status, siren").eq("token_hash", hashToken(partner)).maybeSingle();
    if (row?.status === "invited") {
      // L'attestation ne vaut que pour l'entreprise attestée : SIREN différent → lien sans attestation
      if (row.siren && company?.siren !== row.siren) await admin.from("partner_portfolios").update({ attest_identity: false, attest_iban: null }).eq("id", row.id);
      if (partnerConsent) {
        // Accord explicite, distinct des conditions : enregistré avec sa version, puis lien actif
        // Sans preuve écrite de l'accord, le lien n'est PAS activé : la demande attend dans « À traiter ».
        const { PARTNER_CONSENT_VERSION } = await import("@/app/conditions/version");
        const recorded = await recordConsent({ userId: user.id, organizationId: orgId, subject: "partner_access", version: PARTNER_CONSENT_VERSION, partnerPortfolioId: row.id });
        if (recorded) await activatePortfolio(row.id, orgId, user.id);
        else await admin.from("partner_portfolios").update({ status: "pending", client_org_id: orgId, token_hash: null }).eq("id", row.id);
      } else {
        // Pas d'accord à l'inscription : la demande attend une décision dans « À traiter »
        await admin.from("partner_portfolios").update({ status: "pending", client_org_id: orgId, token_hash: null }).eq("id", row.id);
      }
    }
  }
  redirect(isPartnerOrg ? "/portefeuille" : "/inscription/verification");
}

const orgSchema = z.object({
  companyName: z.string().trim().min(2, "Indiquez le nom de l'entreprise").max(200),
  fullName: z.string().trim().min(2, "Indiquez votre nom").max(120),
});

export async function createOrganization(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = orgSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_organization", {
    org_name: parsed.data.companyName,
    owner_name: parsed.data.fullName,
  });
  if (error) return { error: error.message };
  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * DÉMO UNIQUEMENT (DEMO_MODE=true) : bascule entre les comptes de démonstration
 * pour jouer successivement le client et le partenaire.
 */
export async function switchDemoAccount(formData: FormData) {
  const { env } = await import("@/lib/env");
  if (!env.DEMO_MODE) throw new Error("Bascule de compte désactivée.");
  const { DEMO_ACCOUNTS, DEMO_PASSWORD } = await import("@/core/demo/accounts");
  const account = DEMO_ACCOUNTS.find((a) => a.key === formData.get("account"));
  if (!account) throw new Error("Compte de démo inconnu.");
  const next = String(formData.get("next") ?? "/");

  const supabase = await createClient();
  await supabase.auth.signOut();
  const { data, error } = await supabase.auth.signInWithPassword({ email: account.email, password: DEMO_PASSWORD });
  if (error) throw new Error("Compte de démo introuvable : lancez `pnpm seed`.");
  await recordLogin(data.user, data.session?.access_token);
  afterLogin(data.user, next);
}
