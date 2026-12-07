"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { activateClientEnrolment, clientInvitation } from "@/core/partners/enrolment";
import { isLimited, limitByIp, TOO_MANY } from "@/core/security/rate-limit";
import { CAPTCHA_ERROR, verifyCaptcha } from "@/core/security/turnstile";
import { assessHuman } from "@/core/security/humanity";
import { recordLogin } from "@/core/security/devices";
import { featureGuard } from "@/core/staff/features";

/**
 * ACTIVATION DE L'ESPACE PAR LE CLIENT, depuis le lien envoyé par son partenaire agréé.
 * Le code part TOUJOURS vers l'adresse choisie par le partenaire (jamais une adresse saisie ici) :
 * avoir le lien ne suffit pas, il faut aussi lire la boîte mail du client.
 */
export type ClientState = { sent?: boolean; error?: string; field?: string } | undefined;

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{16,128}$/);

export async function sendClientCode(_: ClientState, form: FormData): Promise<ClientState> {
  const off = await featureGuard("signup");
  if (off) return { error: off };
  const token = tokenSchema.safeParse(form.get("token"));
  if (!token.success) return { error: "Lien invalide." };
  if ((await assessHuman(form, "client-code")).bot) return { sent: true };
  if (!(await verifyCaptcha(form.get("cf-turnstile-response")))) return { error: CAPTCHA_ERROR };
  const inv = await clientInvitation(token.data);
  if (inv === "expired") return { error: "Ce lien a expiré. Demandez à votre partenaire de vous renvoyer une invitation." };
  if (!inv) return { error: "Cette invitation n'est plus valable." };
  if ((await limitByIp("signupCodeIp")) || (await isLimited("loginCodeEmail", inv.email))) return { error: TOO_MANY };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email: inv.email, options: { shouldCreateUser: true } });
  if (error) return { error: error.status === 429 ? "Un code vient déjà d'être envoyé. Patientez une minute avant d'en demander un autre." : "Envoi du code impossible pour l'instant. Réessayez dans une minute." };
  return { sent: true };
}

const NAME_RE = /^[\p{L}][\p{L}' .-]*$/u;
const activateSchema = z.object({
  token: tokenSchema,
  firstName: z.string().trim().min(1, "Indiquez votre prénom.").max(60).regex(NAME_RE, "Le prénom ne doit contenir que des lettres."),
  lastName: z.string().trim().min(1, "Indiquez votre nom.").max(60).regex(NAME_RE, "Le nom ne doit contenir que des lettres."),
  jobTitle: z.string().trim().min(2, "Indiquez votre fonction.").max(120),
  code: z.string().trim().regex(/^\d{6}$/, "Saisissez le code à 6 chiffres reçu par mail."),
  terms: z.literal("on", { error: "Acceptez les conditions d'utilisation pour continuer." }),
  partnerAccess: z.literal("on", { error: "Cochez l'accord donné à votre partenaire : c'est lui qui vous équipe." }),
});

export async function activateClient(_: ClientState, form: FormData): Promise<ClientState> {
  const off = await featureGuard("signup");
  if (off) return { error: off };
  const parsed = activateSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message, field: String(parsed.error.issues[0].path[0] ?? "") };
  if (await limitByIp("signupIp")) return { error: TOO_MANY };
  const d = parsed.data;
  const inv = await clientInvitation(d.token);
  if (inv === "expired") return { error: "Ce lien a expiré. Demandez à votre partenaire de vous renvoyer une invitation." };
  if (!inv) return { error: "Cette invitation n'est plus valable." };

  const supabase = await createClient();
  // Reprise après une erreur : le code a déjà servi et la session est ouverte pour CETTE adresse
  const { data: current } = await supabase.auth.getUser();
  let user = current.user && current.user.email?.toLowerCase() === inv.email.toLowerCase() ? current.user : null;
  if (!user) {
    const { data, error } = await supabase.auth.verifyOtp({ email: inv.email, token: d.code, type: "email" });
    if (error || !data.user || !data.session) return { error: "Code incorrect ou expiré. Vérifiez le dernier mail reçu, ou demandez un nouveau code.", field: "code" };
    user = data.user;
    await recordLogin(data.user, data.session.access_token, { silent: true });
  }
  const r = await activateClientEnrolment({ token: d.token, user: { id: user.id, email: user.email ?? "" }, firstName: d.firstName, lastName: d.lastName, jobTitle: d.jobTitle });
  if (!r.ok) return { error: r.error };
  redirect("/reseau/certification?welcome=1");
}
