"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isLimited, limitByIp, TOO_MANY } from "@/core/security/rate-limit";
import { CAPTCHA_ERROR, verifyCaptcha } from "@/core/security/turnstile";
import { assessHuman } from "@/core/security/humanity";
import { recordLogin } from "@/core/security/devices";
import { proEmail } from "@/lib/pro-email";
import { homeFor } from "@/core/auth/home";

export type FormState = { error?: string } | undefined;
export type CodeState = { error?: string; step?: "code"; email?: string; info?: string } | undefined;

const loginSchema = z.object({
  email: z.email("Adresse email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
  next: z.string().optional(),
});


/** Après une connexion réussie : double authentification activée → code de l'application d'abord. */
async function afterLogin(user: { id: string; factors?: { status: string }[] | null }, next?: string): Promise<never> {
  // Chaque parcours a son accueil : entreprise « / », partenaire « /portefeuille », équipe « /admin » (src/core/auth/home.ts)
  const target = await homeFor(user.id, next);
  if (user.factors?.some((f) => f.status === "verified")) redirect(`/login/2fa?next=${encodeURIComponent(target)}`);
  redirect(target);
}


export async function login(_: FormState, formData: FormData): Promise<FormState> {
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
  await afterLogin(data.user, parsed.data.next);
}

// =============================================================================
// Connexion par code à 6 chiffres envoyé sur l'adresse professionnelle
// =============================================================================
export async function requestLoginCode(_: CodeState, formData: FormData): Promise<CodeState> {
  const parsed = proEmail.safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Robot détecté au rythme : même réponse qu'un succès, mais aucun mail n'est envoyé.
  if ((await assessHuman(formData, "login-code")).bot) return { step: "code", email: parsed.data };
  if (!(await verifyCaptcha(formData.get("cf-turnstile-response")))) return { error: CAPTCHA_ERROR };
  if ((await limitByIp("loginCodeIp")) || (await isLimited("loginCodeEmail", parsed.data))) return { error: TOO_MANY };
  const supabase = await createClient();
  // Connexion seulement : pas de création de compte par ce chemin.
  const { error } = await supabase.auth.signInWithOtp({ email: parsed.data, options: { shouldCreateUser: false } });
  if (error) {
    // Adresse sans compte : même réponse qu'un envoi réussi (on ne révèle pas quelles adresses ont un compte).
    if (error.code === "otp_disabled" || error.code === "signup_disabled" || /signups not allowed/i.test(error.message)) return { step: "code", email: parsed.data };
    // Un code vient de partir : on garde l'écran du code, le précédent reste valable.
    if (error.status === 429 || error.code === "over_email_send_rate_limit") {
      return { step: "code", email: parsed.data, info: "Un code vient déjà d'être envoyé : utilisez le dernier reçu (il peut mettre quelques minutes à arriver). Vous pourrez en redemander un dans une minute." };
    }
    // Panne d'envoi (prestataire de mail) : on le dit, au lieu de faire attendre un mail qui ne viendra pas.
    console.error("[auth] envoi du code impossible :", error.status, error.code, error.message);
    return { error: "L'envoi du mail a échoué. Réessayez dans un instant, ou connectez-vous avec votre mot de passe." };
  }
  return { step: "code", email: parsed.data };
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
  await afterLogin(data.user, parsed.data.next);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
