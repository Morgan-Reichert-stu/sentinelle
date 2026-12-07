import "server-only";
import { env } from "@/lib/env";

/**
 * COURRIER AU SIÈGE : un code à usage unique envoyé par la poste à l'adresse du registre.
 * C'est la preuve la plus solide et la moins chère pour une TPE : seule une personne qui reçoit
 * le courrier de l'entreprise peut le saisir.
 *
 * Prestataire d'envoi de lettres par API (Maileva / La Poste, Merci Facteur…) : à raccorder ici
 * une fois le contrat signé (identifiants dans les variables d'environnement). Tant qu'aucun
 * prestataire n'est branché : simulé en démo (le code est montré à l'écran), indisponible en réel.
 */
export type PostalResult = { ok: true; provider: "simulated" | string } | { ok: false; error: string };

export async function sendPostalCode(letter: { company: string; address: string; recipient: string; code: string }): Promise<PostalResult> {
  if (env.DEMO_MODE) return { ok: true, provider: "simulated" };
  void letter;
  return { ok: false, error: "L'envoi de courrier n'est pas encore disponible. Choisissez la délégation du dirigeant." };
}

/** Texte de la lettre (repris tel quel par le prestataire). */
export function postalLetterText(l: { company: string; recipient: string; code: string }) {
  return `${l.company}\nÀ l'attention de ${l.recipient}\n\nVous (ou un membre de votre entreprise) avez demandé à vérifier votre lien avec ${l.company} sur Sentinelle.\n\nVotre code : ${l.code}\n\nSaisissez-le dans Sentinelle, rubrique « Vérifier mon compte ». Il est valable 15 jours.\nSi vous n'êtes pas à l'origine de cette demande, ne faites rien et prévenez votre dirigeant.`;
}
