"use server";

import { randomBytes } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { hashToken, newToken } from "@/core/network/identity";
import { unsubscribe } from "@/core/newsletter/newsletter";
import { sendMail } from "@/core/security/mailer";
import { limitByIp } from "@/core/security/rate-limit";
import { legalDb, limited, limitedByIp } from "@/app/conditions/db";
import { NEWSLETTER_CONSENT_VERSION } from "@/app/conditions/version";
import { featureGuard } from "@/core/staff/features";

/**
 * LETTRE MENSUELLE : DOUBLE INSCRIPTION (double opt-in).
 *  1. le formulaire enregistre l'adresse « en attente » (pending) avec la preuve de la demande
 *     (date, version du texte d'information, source) et envoie un lien de confirmation (48 h) ;
 *  2. le clic sur « Je confirme » de la page /newsletter/confirmer passe l'adresse « active » (confirmed_at).
 * Seules les adresses actives recevront la lettre (activeSubscribers). Personne ne peut abonner l'adresse d'un autre.
 * Réponse identique dans tous les cas : le formulaire ne révèle jamais si une adresse est déjà connue.
 */

export type SubscribeState = { ok: boolean; error?: string } | null;

const emailSchema = z.string().trim().toLowerCase().max(254).email();
const TTL_MS = 48 * 3600 * 1000;
const RESEND_MS = 10 * 60 * 1000;

export async function subscribeNewsletter(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const off = await featureGuard("newsletter");
  if (off) return { ok: false, error: off };
  // Limite partagée en base (5 inscriptions par IP toutes les 10 minutes)
  if (await limitByIp("newsletterIp")) return { ok: false, error: "Trop de tentatives, réessayez dans quelques minutes." };

  const parsed = emailSchema.safeParse(String(formData.get("email") ?? "").slice(0, 254));
  if (!parsed.success) return { ok: false, error: "Adresse e-mail invalide. Exemple : prenom@entreprise.fr" };
  const email = parsed.data;

  // Connecté ? L'inscription est rattachée à l'entreprise (lecture soumise à la RLS).
  let organizationId: string | null = null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const { data: m } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    organizationId = m?.organization_id ?? null;
  }
  const source = organizationId ? "console" : "public";

  const db = legalDb();
  const { data: existing, error: readError } = await db
    .from("newsletter_subscribers")
    .select("id, status, confirm_sent_at")
    .eq("email", email)
    .maybeSingle();
  if (readError) return { ok: false, error: "Inscription impossible pour le moment." };

  // Déjà abonnée : rien à faire, même réponse. Lien envoyé il y a moins de 10 min : pas de nouvel envoi.
  if (existing?.status === "active") return { ok: true };
  if (existing?.confirm_sent_at && Date.now() - new Date(existing.confirm_sent_at).getTime() < RESEND_MS) return { ok: true };
  // Une adresse peut recevoir au plus 3 liens par jour, quelle que soit l'IP.
  if (await limited(`newsletterEmail:${email}`, 3, 86_400)) return { ok: true };

  const { token, hash } = newToken();
  const now = new Date();
  const proof = {
    status: "pending",
    source,
    consent_text_version: NEWSLETTER_CONSENT_VERSION,
    consent_requested_at: now.toISOString(),
    confirm_token_hash: hash,
    confirm_expires_at: new Date(now.getTime() + TTL_MS).toISOString(),
    confirm_sent_at: now.toISOString(),
    ...(organizationId ? { organization_id: organizationId } : {}),
  };
  const { error } = existing
    ? await db.from("newsletter_subscribers").update(proof).eq("id", existing.id)
    : await db.from("newsletter_subscribers").insert({ email, unsubscribe_token: randomBytes(24).toString("base64url"), ...proof });
  // Course entre deux envois simultanés : l'adresse existe déjà, même réponse.
  if (error && error.code !== "23505") return { ok: false, error: "Inscription impossible pour le moment." };

  const url = `${env.APP_URL.replace(/\/$/, "")}/newsletter/confirmer?t=${token}`;
  const sent = await sendMail({
    to: email,
    subject: "Confirmez votre inscription à « Le mois de la fraude »",
    text:
      `Bonjour,\n\nQuelqu'un, sans doute vous, a demandé à recevoir « Le mois de la fraude », la lettre mensuelle de Sentinelle.\n\n` +
      `Pour confirmer, ouvrez ce lien (valable 48 heures) puis cliquez sur « Je confirme » :\n${url}\n\n` +
      `Sans confirmation, vous ne recevrez rien et votre adresse ne sera pas utilisée.\n\n` +
      `Votre adresse ne sert qu'à cette lettre. Chaque numéro contiendra un lien de désinscription.\n\nL'équipe Sentinelle`,
  });
  if (!sent) console.warn("[newsletter] mail de confirmation non envoyé");
  return { ok: true };
}

export type ConfirmState = { ok?: boolean; error?: string } | undefined;

/** Confirmation (bouton : un antivirus qui ouvre le lien ne confirme rien). */
export async function confirmNewsletter(_: ConfirmState, form: FormData): Promise<ConfirmState> {
  const token = String(form.get("t") ?? "");
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return { error: "Lien invalide." };
  if (await limitedByIp("newsletterConfirmIp", 20, 600)) return { error: "Trop de tentatives. Réessayez dans quelques minutes." };
  const now = new Date().toISOString();
  const { data } = await legalDb()
    .from("newsletter_subscribers")
    .update({ status: "active", confirmed_at: now, confirm_token_hash: null, confirm_expires_at: null })
    .eq("confirm_token_hash", hashToken(token))
    .eq("status", "pending")
    .gt("confirm_expires_at", now)
    .select("id");
  if (!data?.length) return { error: "Ce lien a expiré ou a déjà servi. Inscrivez-vous à nouveau depuis la page de la lettre." };
  return { ok: true };
}

/** Désinscription : bouton (POST). Un simple aperçu du lien par un antivirus ne désinscrit personne. */
export async function unsubscribeNewsletter(_: ConfirmState, form: FormData): Promise<ConfirmState> {
  const token = String(form.get("t") ?? "");
  return (await unsubscribe(token)) ? { ok: true } : { error: "Lien invalide ou expiré. Utilisez le lien en bas du dernier mail reçu." };
}
