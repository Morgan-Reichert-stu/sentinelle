import "server-only";
import { env } from "@/lib/env";
import { sendMail } from "@/core/security/mailer";

/**
 * Mail d'invitation au Réseau Sentinelle, envoyé au tiers invité par un client.
 * Le lien part TOUJOURS vers l'adresse officielle (APP_URL), jamais vers un hôte tiré de la requête.
 * Renvoie false si aucun prestataire d'envoi n'a accepté le mail (le lien reste affiché à l'écran).
 */
export async function sendInvitationMail(input: { to: string; inviterName: string; companyName: string; token: string; message?: string | null }): Promise<boolean> {
  const url = `${env.APP_URL.replace(/\/$/, "")}/rejoindre/${input.token}`;
  return sendMail({
    to: input.to,
    subject: `${input.inviterName} vous invite sur Sentinelle`,
    text:
      `Bonjour,\n\n${input.inviterName} travaille avec ${input.companyName} et vous invite à rejoindre Sentinelle, le registre de confiance des entreprises : ` +
      `vos clients pourront vérifier vos mails et vos coordonnées bancaires, et vous serez prévenu si quelqu'un se fait passer pour vous.` +
      (input.message ? `\n\nSon message : « ${input.message} »` : "") +
      `\n\nRejoindre Sentinelle (gratuit) : ${url}\n\nSi vous ne connaissez pas ${input.inviterName}, ignorez ce mail.\n\nL'équipe Sentinelle`,
  });
}
