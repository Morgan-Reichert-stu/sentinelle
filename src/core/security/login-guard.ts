import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { LIMITS, countFailure, isAlreadyLimited } from "./rate-limit";

/**
 * CODE DE CONNEXION À 6 CHIFFRES : limite PAR ADRESSE visée, en plus de la limite par IP.
 * Un attaquant qui répartit ses essais sur beaucoup d'adresses IP reste bloqué après 10 échecs par heure.
 *
 * Usage (connexion et inscription, avant tout appel à verifyOtp) :
 *   if (await loginCodeBlocked(email)) return { error: TOO_MANY };
 *   const { error } = await supabase.auth.verifyOtp(…);
 *   if (error) await loginCodeFailed(email);
 *
 * Base indisponible : on bloque (fail closed, voir rate-limit.ts).
 */
export async function loginCodeBlocked(email: string): Promise<boolean> {
  return isAlreadyLimited("loginVerifyEmail", email.trim());
}

/**
 * Compte un code faux. Au 10e échec : le code en cours est remplacé (il ne vaut plus rien)
 * et la personne reçoit un mail d'avertissement. Rien n'est révélé à l'écran (pas d'énumération des comptes).
 */
export async function loginCodeFailed(email: string): Promise<void> {
  const address = email.trim().toLowerCase();
  const hits = await countFailure("loginVerifyEmail", address);
  if (hits !== LIMITS.loginVerifyEmail.max) return;
  const db = createAdminClient();
  // Nouveau jeton à usage unique généré côté serveur, jamais envoyé : l'ancien code est invalidé.
  const { error } = await db.auth.admin.generateLink({ type: "magiclink", email: address });
  if (error) return; // compte inexistant : rien à invalider, rien à prévenir
  const { sendMail } = await import("./mailer");
  await sendMail({
    to: address,
    subject: "Sentinelle : plusieurs codes de connexion faux sur votre compte",
    text: [
      "Bonjour,",
      "",
      "Quelqu'un a saisi 10 codes de connexion faux pour votre adresse au cours de la dernière heure.",
      "Par sécurité, le dernier code envoyé ne fonctionne plus et les essais sont suspendus pendant une heure.",
      "",
      "Si c'était vous : patientez, puis demandez un nouveau code.",
      "Si ce n'était pas vous : vous n'avez rien à faire, votre compte est protégé. Activez la double authentification dans Réglages > Sécurité si ce n'est pas déjà fait.",
      "",
      "Sentinelle",
    ].join("\n"),
  });
}
