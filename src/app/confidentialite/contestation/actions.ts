"use server";

import { z } from "zod";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken, newToken } from "@/core/network/identity";
import { detectKind, KIND_LABEL } from "@/core/protection/threats";
import { sendMail } from "@/core/security/mailer";
import { CAPTCHA_ERROR, verifyCaptcha } from "@/core/security/turnstile";
import { legalDb, limitedByIp } from "@/app/conditions/db";
import { mailRequester, notifyTeamOfDispute } from "./team";

/**
 * CONTESTATION PUBLIQUE (sans compte) d'une inscription dans la base de menaces.
 *  1. la personne décrit la valeur concernée et sa demande ;
 *  2. un lien de confirmation part à son adresse (preuve qu'elle la reçoit) ;
 *  3. une fois confirmée, la demande passe « reçue » (open) : l'équipe est prévenue par mail
 *     (lien d'examen) et la personne reçoit un accusé avec la date limite de réponse (un mois) ;
 *  4. l'équipe la met « en examen » (l'inscription est alors suspendue), puis décide
 *     (retrait ou maintien motivé) : la personne reçoit la décision par mail.
 * La suspension n'est pas automatique à la confirmation : sinon un fraudeur pourrait faire
 * taire sa propre inscription en la contestant (RGPD art. 18(2) : protection des droits d'autrui).
 * Aucune réponse ne révèle si la valeur figure dans la base : même message dans tous les cas.
 * La valeur elle-même n'est pas conservée : seulement le lien vers l'inscription, s'il y en a une.
 */

export type DisputeState = { ok?: boolean; error?: string; field?: string; demoUrl?: string } | undefined;

const TTL_MS = 48 * 3600 * 1000;

const schema = z.object({
  value: z.string().trim().min(3, "Indiquez la valeur concernée.").max(300),
  name: z.string().trim().min(2, "Indiquez votre nom.").max(120),
  email: z.string().trim().toLowerCase().max(254).email("Adresse mail invalide."),
  reason: z.string().trim().min(10, "Expliquez en quelques mots (10 caractères minimum).").max(2000, "2 000 caractères au plus."),
  standing: z.literal("on", { error: "Confirmez être concerné(e) par cette inscription." }),
});

export async function submitDispute(_: DisputeState, form: FormData): Promise<DisputeState> {
  if (!(await verifyCaptcha(form.get("cf-turnstile-response")))) return { error: CAPTCHA_ERROR };
  if (await limitedByIp("publicDisputeIp", 5, 3600)) return { error: "Trop de demandes depuis votre connexion. Réessayez dans une heure." };

  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, field: String(issue.path[0] ?? "") };
  }
  const { value, name, email, reason } = parsed.data;
  const detected = detectKind(value);
  if (!detected) return { error: "Format non reconnu. Saisissez une adresse mail, un domaine, un IBAN, un numéro ou un lien.", field: "value" };

  // L'inscription correspondante, si elle existe (jamais révélé à la personne)
  const { data: found } = await createAdminClient().rpc("lookup_identifier", { kind: detected.kind, raw: detected.value });
  const entryId = (found as { entry_id: string }[] | null)?.[0]?.entry_id ?? null;

  const { token, hash } = newToken();
  const { error } = await legalDb().from("reputation_disputes").insert({
    entry_id: entryId,
    organization_id: null,
    requester_name: name,
    requester_email: email,
    reason,
    status: "pending_email",
    channel: "public",
    identifier_kind: detected.kind,
    email_token_hash: hash,
    email_expires_at: new Date(Date.now() + TTL_MS).toISOString(),
  });
  if (error) {
    console.error("[contestation] enregistrement impossible", error.message);
    return { error: "Enregistrement impossible pour le moment. Réessayez dans un instant." };
  }

  const url = `${env.APP_URL.replace(/\/$/, "")}/confidentialite/contestation/confirmer?t=${token}`;
  const sent = await sendMail({
    to: email,
    subject: "Confirmez votre demande de contestation sur Sentinelle",
    text:
      `Bonjour,\n\nVous avez demandé l'examen d'une inscription dans la base de menaces de Sentinelle (${KIND_LABEL[detected.kind].toLowerCase()}).\n\n` +
      `Pour que votre demande soit examinée, confirmez-la en ouvrant ce lien, valable 48 heures :\n${url}\n\n` +
      `Si vous n'êtes pas à l'origine de cette demande, ignorez ce mail : rien ne sera fait.\n\n` +
      `Sentinelle ne vous demandera jamais de mot de passe, de code ni de coordonnées bancaires par mail.\n\nL'équipe Sentinelle`,
  });
  if (!sent && !env.DEMO_MODE) console.warn("[contestation] mail de confirmation non envoyé");
  // Démo : les adresses sont souvent fictives, le lien est montré à l'écran (clairement étiqueté)
  return { ok: true, demoUrl: env.DEMO_MODE ? url : undefined };
}

export type ConfirmState = { ok?: boolean; error?: string } | undefined;

/** Confirmation par le lien reçu (bouton sur la page : un simple aperçu du lien ne confirme rien). */
export async function confirmDispute(_: ConfirmState, form: FormData): Promise<ConfirmState> {
  const token = String(form.get("t") ?? "");
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return { error: "Lien invalide." };
  if (await limitedByIp("publicDisputeConfirmIp", 20, 600)) return { error: "Trop de tentatives. Réessayez dans quelques minutes." };
  const now = new Date();
  const { data, error } = await legalDb()
    .from("reputation_disputes")
    .update({ status: "open", email_verified_at: now.toISOString(), email_token_hash: null, email_expires_at: null })
    .eq("email_token_hash", hashToken(token))
    .eq("status", "pending_email")
    .gt("email_expires_at", now.toISOString())
    .select("id, requester_email");
  if (error) {
    console.error("[contestation] confirmation impossible", error.message);
    return { error: "Confirmation impossible pour le moment. Réessayez dans un instant." };
  }
  const row = (data as { id: string; requester_email: string }[] | null)?.[0];
  if (!row) return { error: "Ce lien a expiré ou a déjà servi. Si besoin, faites une nouvelle demande." };
  // L'équipe est prévenue, la personne reçoit l'accusé (date limite). Un mail perdu ne défait pas la demande :
  // elle reste dans la file des demandes en retard (vue disputes_overdue).
  await notifyTeamOfDispute(row.id);
  if (await mailRequester(row.requester_email, "received", { receivedAt: now })) {
    await legalDb().from("reputation_disputes").update({ requester_notified_at: now.toISOString() }).eq("id", row.id);
  }
  return { ok: true };
}
