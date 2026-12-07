"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { FREE_EMAIL_PROVIDERS } from "@/ai/tools/lib/strings";

export type FormState = { error?: string } | undefined;
export type CodeState = { error?: string; step?: "code"; email?: string; info?: string } | undefined;

/** Adresse professionnelle uniquement : les messageries grand public sont refusées. */
function proEmailError(email: string) {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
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

/** N'autorise que les redirections internes (évite les redirections ouvertes). */
function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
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
  const { error } = await supabase.auth.signInWithPassword({ email: account.email, password: DEMO_PASSWORD });
  if (error) return { error: "Compte de démo introuvable : relancez `pnpm seed`." };
  redirect(safeNext(next));
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const shortcut = await demoShortcut(formData.get("email"), String(formData.get("next") ?? "/"));
  if (shortcut) return shortcut;
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  // Message volontairement générique : ne révèle pas si le compte existe.
  if (error) return { error: "Email ou mot de passe incorrect." };

  redirect(safeNext(parsed.data.next));
}

// =============================================================================
// Connexion par code à 6 chiffres envoyé sur l'adresse professionnelle
// =============================================================================
export async function requestLoginCode(_: CodeState, formData: FormData): Promise<CodeState> {
  const shortcut = await demoShortcut(formData.get("email"), String(formData.get("next") ?? "/"));
  if (shortcut) return shortcut;
  const parsed = proEmail.safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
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
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.code, type: "email" });
  if (error) return { step: "code", email, error: "Code incorrect ou expiré. Vérifiez le dernier mail reçu, ou demandez un nouveau code." };
  redirect(safeNext(parsed.data.next));
}

const signupSchema = z.object({
  siren: z.string().trim().optional(),
  address: z.string().trim().max(200).optional(),
  companyName: z.string().trim().min(2, "Indiquez le nom de l'entreprise").max(200),
  fullName: z.string().trim().min(2, "Indiquez votre nom").max(120),
  jobTitle: z.string().trim().min(2, "Indiquez votre fonction").max(120),
  email: proEmail,
  code: z.string().trim().regex(/^\d{6}$/, "Saisissez le code à 6 chiffres reçu par mail."),
  consent: z.literal("on", { error: "Acceptez les conditions d'utilisation pour continuer." }),
  invite: z.string().trim().optional(),
  partner: z.string().trim().optional(),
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
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const { data: taken } = await createAdminClient().from("organizations").select("id").eq("siren", siren).maybeSingle();
  if (taken) return { status: "taken", siren };
  const e = await lookupCompanyRecord(siren);
  if (!e) return { status: "unknown", siren };
  const { source: _source, ...entry } = e;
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
export type SignupCodeState = { error?: string; sent?: boolean } | undefined;
const sendCodeSchema = signupSchema.pick({ email: true, fullName: true, siren: true });

export async function sendSignupCode(_: SignupCodeState, formData: FormData): Promise<SignupCodeState> {
  const parsed = sendCodeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.siren) {
    const c = await lookupCompany(parsed.data.siren);
    if (c.status === "invalid") return { error: c.error };
    if (c.status === "taken") return { error: "Cette entreprise a déjà un espace Sentinelle : demandez une invitation à son administrateur." };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email: parsed.data.email, options: { shouldCreateUser: true, data: { full_name: parsed.data.fullName } } });
  if (error) return { error: "Envoi du code impossible pour l'instant. Réessayez dans une minute." };
  return { sent: true };
}

/** L'entreprise a déjà un espace : on prévient ses administrateurs (sans rien révéler au demandeur). */
export async function requestToJoin(siren: string, fullName: string, email: string): Promise<{ ok?: string; error?: string }> {
  const parsed = z.object({ siren: z.string().regex(/^\d{9}$/), fullName: z.string().trim().min(2).max(120), email: proEmail }).safeParse({ siren, fullName, email });
  if (!parsed.success) return { error: "Indiquez d'abord votre nom et votre adresse professionnelle." };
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

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { fullName, companyName, jobTitle, email, code, siren, invite, partner, kind, address } = parsed.data;

  // Une entreprise = une page : on vérifie le SIREN avant de créer le compte
  let company: CompanyLookup | null = null;
  if (siren) {
    company = await lookupCompany(siren);
    if (company.status === "invalid") return { error: company.error };
    if (company.status === "taken") return { error: "Cette entreprise a déjà un espace Sentinelle. Demandez une invitation à son administrateur, ou contactez-nous si vous pensez qu'il s'agit d'une usurpation." };
  }

  const supabase = await createClient();
  // Le code prouve que la personne reçoit bien les mails à cette adresse
  const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
  if (error || !data.session || !data.user) return { error: "Code incorrect ou expiré. Vérifiez le dernier mail reçu, ou demandez un nouveau code." };

  const { data: orgId, error: orgError } = await supabase.rpc("create_organization", {
    org_name: company?.status === "found" ? company.name : companyName,
    owner_name: fullName,
  });
  if (orgError || !orgId) return { error: "Création de l'entreprise impossible. Réessayez dans un instant." };

  const { createAdminClient } = await import("@/lib/supabase/admin");
  const { slugify } = await import("@/core/network/identity");
  const { recomputeLevel } = await import("@/core/network/registry");
  const admin = createAdminClient();
  await admin.from("organization_members").update({ job_title: jobTitle }).eq("organization_id", orgId).eq("user_id", data.user!.id);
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
      })
      .eq("id", orgId);
    await recomputeLevel(orgId);
  }

  // Invitation au Réseau Sentinelle : relation avec l'invitant
  if (invite) {
    const { acceptInvitation } = await import("@/core/network/invitations");
    try {
      await acceptInvitation(invite, orgId, data.user!.id);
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
      await activatePortfolio(row.id, orgId, data.user!.id);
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
  const { error } = await supabase.auth.signInWithPassword({ email: account.email, password: DEMO_PASSWORD });
  if (error) throw new Error("Compte de démo introuvable : lancez `pnpm seed`.");
  redirect(safeNext(next));
}
