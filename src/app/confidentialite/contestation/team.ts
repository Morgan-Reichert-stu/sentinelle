import "server-only";
import { env } from "@/lib/env";
import { newToken } from "@/core/network/identity";
import { KIND_LABEL, type ThreatKind } from "@/core/protection/threats";
import { sendMail } from "@/core/security/mailer";
import { legalDb } from "@/app/conditions/db";

/**
 * SUIVI DES CONTESTATIONS PAR L'ÉQUIPE (migration 0026, sections 3 et 5).
 * - notifyTeamOfDispute : une contestation est reçue → mail à l'équipe avec un lien d'examen
 *   personnel (jeton haché en base) vers /confidentialite/contestation/examen.
 *   Adresse : DISPUTES_TEAM_EMAIL, à défaut l'expéditeur MAIL_FROM (la boîte de l'équipe).
 *   À appeler aussi depuis la console quand un membre conteste (canal « console »).
 * - mailRequester : accusé de réception, mise en examen, décision.
 * Le délai légal de réponse est d'un mois (RGPD art. 12(3)) : la vue disputes_overdue
 * liste les demandes de plus de 20 jours, rappelées dans chaque mail à l'équipe.
 */

export const RESPONSE_DELAY_DAYS = 30;

export function teamAddress(): string {
  return (process.env.DISPUTES_TEAM_EMAIL || env.MAIL_FROM).trim();
}

const appUrl = () => env.APP_URL.replace(/\/$/, "");

export function answerDeadline(from: Date): string {
  const d = new Date(from.getTime() + RESPONSE_DELAY_DAYS * 86_400_000);
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
}

type DisputeRow = {
  id: string;
  channel: string;
  identifier_kind: ThreatKind | null;
  reason: string;
  requester_name: string;
  requester_email: string;
  created_at: string;
  email_verified_at: string | null;
};

/** Prévient l'équipe d'une contestation reçue. Renvoie false si rien n'a pu partir. */
export async function notifyTeamOfDispute(disputeId: string): Promise<boolean> {
  const { token, hash } = newToken();
  const { data, error } = await legalDb()
    .from("reputation_disputes")
    .update({ review_token_hash: hash, team_notified_at: new Date().toISOString() })
    .eq("id", disputeId)
    .in("status", ["open", "in_review"])
    .select("id, channel, identifier_kind, reason, requester_name, requester_email, created_at, email_verified_at")
    .maybeSingle();
  if (error || !data) {
    console.error("[contestation] lien d'examen non créé", error?.message ?? "introuvable");
    return false;
  }
  const d = data as DisputeRow;
  const { count } = await legalDb().from("disputes_overdue").select("id", { count: "exact", head: true });
  const received = new Date(d.email_verified_at ?? d.created_at);
  const kind = d.identifier_kind ? KIND_LABEL[d.identifier_kind].toLowerCase() : "valeur non précisée";
  const sent = await sendMail({
    to: teamAddress(),
    subject: `Contestation reçue (${kind}) : réponse avant le ${answerDeadline(received)}`,
    text:
      `Une contestation de la base de menaces vient d'être reçue (${d.channel === "public" ? "sans compte, adresse confirmée" : "depuis la console"}).\n\n` +
      `Demandeur : ${d.requester_name} <${d.requester_email}>\nType : ${kind}\nMotif :\n${d.reason}\n\n` +
      `Examiner et décider (lien personnel, ne pas transférer) :\n${appUrl()}/confidentialite/contestation/examen?t=${token}\n\n` +
      `Réponse obligatoire avant le ${answerDeadline(received)} (un mois, RGPD art. 12).\n` +
      `Demandes en attente depuis plus de 20 jours : ${count ?? "inconnu"}.\n\n` +
      `Mettre « en examen » suspend l'inscription (elle n'alerte plus) jusqu'à la décision.`,
  });
  if (!sent) console.warn("[contestation] mail à l'équipe non envoyé");
  return sent;
}

type RequesterMail = "received" | "in_review" | "accepted" | "rejected";

/** Mail au demandeur à chaque étape. Le motif d'un maintien est toujours donné. */
export async function mailRequester(to: string, step: RequesterMail, opts: { receivedAt: Date; note?: string | null }): Promise<boolean> {
  const deadline = answerDeadline(opts.receivedAt);
  const bodies: Record<RequesterMail, { subject: string; text: string }> = {
    received: {
      subject: "Votre contestation est bien reçue",
      text:
        `Votre demande est bien reçue. Nous vous répondrons par mail au plus tard le ${deadline}.\n\n` +
        `Nous pourrons vous demander une preuve que la valeur contestée vous concerne.`,
    },
    in_review: {
      subject: "Votre contestation est en examen",
      text:
        `Nous examinons votre demande. Pendant l'examen, l'inscription contestée est suspendue : elle ne déclenche plus d'alerte.\n\n` +
        `Vous recevrez notre décision par mail au plus tard le ${deadline}.`,
    },
    accepted: {
      subject: "Votre contestation est acceptée",
      text:
        `Après examen, l'inscription contestée a été retirée de la base de menaces, avec les signalements qui la concernaient.` +
        (opts.note ? `\n\nPrécision de l'équipe :\n${opts.note}` : ""),
    },
    rejected: {
      subject: "Votre contestation : l'inscription est maintenue",
      text:
        `Après examen, l'inscription est maintenue. Voici pourquoi :\n${opts.note ?? ""}\n\n` +
        `Vous pouvez nous répondre avec de nouveaux éléments. Vous pouvez aussi saisir la CNIL (cnil.fr/plaintes).`,
    },
  };
  const b = bodies[step];
  const ok = await sendMail({
    to,
    subject: `${b.subject} (Sentinelle)`,
    text:
      `Bonjour,\n\n${b.text}\n\n` +
      `Politique de confidentialité : ${appUrl()}/confidentialite\n\n` +
      `Sentinelle ne vous demandera jamais de mot de passe, de code ni de coordonnées bancaires par mail.\n\nL'équipe Sentinelle`,
  });
  if (!ok) console.warn(`[contestation] mail au demandeur non envoyé (${step})`);
  return ok;
}
