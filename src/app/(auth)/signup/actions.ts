"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidSiren, normalizeSiren } from "@/lib/siren";
import { proEmail } from "@/lib/pro-email";
import { lookupCompanyRecord } from "@/core/directory/directory";
import { isLimited, limitByIp, TOO_MANY } from "@/core/security/rate-limit";
import { CAPTCHA_ERROR, verifyCaptcha } from "@/core/security/turnstile";
import { assessHuman } from "@/core/security/humanity";
import { recordLogin } from "@/core/security/devices";
import { featureGuard } from "@/core/staff/features";
import { createPartnerApplication } from "@/core/partners/enrolment";
import { WAITLIST_CONSENT_VERSION } from "@/app/conditions/version";

/**
 * V1 : une entreprise ne s'inscrit plus seule (elle est inscrite par sa banque, son cabinet ou son assureur).
 *  - joinWaitlist : « Mon entreprise veut être protégée », sans compte (table waitlist_requests) ;
 *  - sendPartnerCode + applyAsPartner : candidature d'un partenaire, adresse prouvée par un code à 6 chiffres,
 *    puis vérification À LA MAIN par l'équipe Sentinelle (/admin/partenaires).
 */
export type FieldState = { ok?: boolean; error?: string; field?: string } | undefined;

// -----------------------------------------------------------------------------
// Entreprise retrouvée au registre (liste d'attente et candidature partenaire)
// -----------------------------------------------------------------------------
export type CompanyCheck =
  | { status: "found"; siren: string; name: string; address: string }
  | { status: "taken"; siren: string; name: string }
  | { status: "invalid"; error: string };

export async function checkCompany(raw: string): Promise<CompanyCheck> {
  const siren = normalizeSiren(String(raw ?? ""));
  if (!isValidSiren(siren)) return { status: "invalid", error: "Ce SIREN n'est pas valide : 9 chiffres, avec une clé de contrôle correcte." };
  if (await limitByIp("companyLookupIp")) return { status: "invalid", error: TOO_MANY };
  const e = await lookupCompanyRecord(siren);
  if (!e) return { status: "invalid", error: "Entreprise introuvable au registre des entreprises. Vérifiez le SIREN." };
  if (e.closed) return { status: "invalid", error: `${e.name} est fermée au registre des entreprises.` };
  const { data: org } = await createAdminClient().from("organizations").select("id").eq("siren", siren).maybeSingle();
  if (org) return { status: "taken", siren, name: e.name };
  return { status: "found", siren, name: e.name, address: e.address };
}

// -----------------------------------------------------------------------------
// Liste d'attente
// -----------------------------------------------------------------------------
const NAME_RE = /^[\p{L}][\p{L}' .-]*$/u;
const waitlistSchema = z.object({
  siren: z.string().trim().min(1, "Choisissez votre entreprise dans la liste, ou tapez son SIREN."),
  contactName: z.string().trim().min(3, "Indiquez votre prénom et votre nom.").max(120).regex(NAME_RE, "Le nom ne doit contenir que des lettres."),
  email: proEmail,
  partnerHint: z.string().trim().max(120, "120 caractères au plus.").optional(),
  consent: z.literal("on", { error: "Cochez la case pour que nous puissions vous recontacter." }),
});

export async function joinWaitlist(_: FieldState, form: FormData): Promise<FieldState> {
  const off = await featureGuard("signup");
  if (off) return { error: off };
  const parsed = waitlistSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message, field: String(parsed.error.issues[0].path[0] ?? "") };
  // Robot détecté au rythme : même réponse qu'un succès, rien n'est enregistré.
  if ((await assessHuman(form, "waitlist")).bot) return { ok: true };
  if (!(await verifyCaptcha(form.get("cf-turnstile-response")))) return { error: CAPTCHA_ERROR };
  if (await limitByIp("waitlistIp")) return { error: TOO_MANY };

  const company = await checkCompany(parsed.data.siren);
  if (company.status === "invalid") return { error: company.error, field: "siren" };
  if (company.status === "taken") return { error: `${company.name} a déjà un espace Sentinelle : demandez à son administrateur de vous inviter (Réglages > Équipe).`, field: "siren" };

  const { error } = await createAdminClient()
    .from("waitlist_requests")
    .upsert(
      {
        siren: company.siren,
        company_name: company.name,
        contact_name: parsed.data.contactName,
        email: parsed.data.email,
        partner_hint: parsed.data.partnerHint || null,
        consent_version: WAITLIST_CONSENT_VERSION,
      },
      // Même entreprise, même adresse : une seule demande (pas d'erreur, pas de doublon)
      { onConflict: "siren,email", ignoreDuplicates: true },
    );
  if (error) return { error: "Enregistrement impossible pour le moment. Réessayez dans un instant." };
  return { ok: true };
}

// -----------------------------------------------------------------------------
// Candidature d'un partenaire (cabinet, assureur ou courtier, banque)
// -----------------------------------------------------------------------------
const partnerSchema = z.object({
  siren: z.string().trim().min(1, "Indiquez le SIREN de votre organisme."),
  kind: z.enum(["accountant", "insurer", "bank"], { error: "Indiquez le type d'organisme." }),
  registration: z.string().trim().min(4, "Indiquez votre numéro d'inscription ou d'agrément.").max(60).regex(/^[\p{L}\d][\p{L}\d .\/-]*$/u, "Le numéro ne contient que des lettres, des chiffres, des espaces, « - », « . » ou « / »."),
  firstName: z.string().trim().min(1, "Indiquez votre prénom.").max(60).regex(NAME_RE, "Le prénom ne doit contenir que des lettres."),
  lastName: z.string().trim().min(1, "Indiquez votre nom.").max(60).regex(NAME_RE, "Le nom ne doit contenir que des lettres."),
  role: z.string().trim().min(2, "Indiquez votre fonction.").max(120),
  email: proEmail,
  code: z.string().trim().regex(/^\d{6}$/, "Saisissez le code à 6 chiffres reçu par mail."),
  consent: z.literal("on", { error: "Acceptez les conditions d'utilisation pour continuer." }),
});

export type PartnerCodeState = { sent?: boolean; error?: string; field?: string; retryIn?: number } | undefined;

/** Traduit les erreurs d'envoi de Supabase en consignes claires. */
function sendError(e: { status?: number; code?: string; message?: string }): PartnerCodeState {
  const wait = Number(/(\d+)\s*seconds?/.exec(e.message ?? "")?.[1] ?? 60);
  if (e.status === 429 || e.code === "over_email_send_rate_limit" || e.code === "over_request_rate_limit")
    return { error: `Un code vient déjà d'être envoyé. Patientez ${wait} secondes avant d'en demander un autre.`, retryIn: wait };
  if (e.code === "email_address_invalid") return { error: "Cette adresse ne peut pas recevoir de mail. Vérifiez-la." };
  return { error: "Envoi du code impossible pour l'instant. Réessayez dans une minute." };
}

const codeRequestSchema = partnerSchema.pick({ siren: true, firstName: true, lastName: true, email: true });

export async function sendPartnerCode(_: PartnerCodeState, form: FormData): Promise<PartnerCodeState> {
  const off = await featureGuard("partner_signup");
  if (off) return { error: off };
  const parsed = codeRequestSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message, field: String(parsed.error.issues[0].path[0] ?? "") };
  if ((await assessHuman(form, "partner-code")).bot) return { sent: true };
  if (!(await verifyCaptcha(form.get("cf-turnstile-response")))) return { error: CAPTCHA_ERROR };
  if ((await limitByIp("signupCodeIp")) || (await isLimited("loginCodeEmail", parsed.data.email))) return { error: TOO_MANY, retryIn: 600 };
  const company = await checkCompany(parsed.data.siren);
  if (company.status === "invalid") return { error: company.error, field: "siren" };
  if (company.status === "taken") return { error: "Cet organisme a déjà un espace Sentinelle : demandez à son administrateur de vous inviter.", field: "siren" };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: true, data: { full_name: `${parsed.data.firstName} ${parsed.data.lastName}` } },
  });
  if (error) return sendError(error);
  return { sent: true };
}

export async function applyAsPartner(_: FieldState, form: FormData): Promise<FieldState> {
  const off = await featureGuard("partner_signup");
  if (off) return { error: off };
  const parsed = partnerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message, field: String(parsed.error.issues[0].path[0] ?? "") };
  if (await limitByIp("signupIp")) return { error: TOO_MANY };
  const d = parsed.data;
  const siren = normalizeSiren(d.siren);
  if (!isValidSiren(siren)) return { error: "Ce SIREN n'est pas valide.", field: "siren" };

  const supabase = await createClient();
  // Reprise après une erreur : le code a déjà servi et la session est ouverte pour CETTE adresse
  const { data: current } = await supabase.auth.getUser();
  let user = current.user && current.user.email?.toLowerCase() === d.email ? current.user : null;
  if (!user) {
    const { data, error } = await supabase.auth.verifyOtp({ email: d.email, token: d.code, type: "email" });
    if (error || !data.user || !data.session) return { error: "Code incorrect ou expiré. Vérifiez le dernier mail reçu, ou demandez un nouveau code.", field: "code" };
    user = data.user;
    await recordLogin(data.user, data.session.access_token, { silent: true });
  }

  const r = await createPartnerApplication({
    userId: user.id,
    email: d.email,
    siren,
    kind: d.kind,
    registration: d.registration.toUpperCase(),
    fullName: `${d.firstName} ${d.lastName}`,
    role: d.role,
  });
  if (!r.ok) return { error: r.error };
  redirect("/portefeuille");
}
