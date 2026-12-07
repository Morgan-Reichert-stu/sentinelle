"use server";

import { getSession } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { confirmPhoneLink } from "@/core/security/phone-link";
import { sendMail } from "@/core/security/mailer";

export async function linkThisPhone(token: string): Promise<{ ok?: string; error?: string }> {
  const s = await getSession();
  const r = await confirmPhoneLink(token, s.userId);
  if ("error" in r) return { error: r.error };
  await audit({ organizationId: s.organization.id, actorUserId: s.userId, action: "account.phone_linked", metadata: { device: r.label } });
  await sendMail({ to: s.email, subject: "Nouveau téléphone de confiance", text: `Bonjour,\n\n${r.label} est désormais le téléphone de confiance de votre compte Sentinelle : c'est lui qui validera les actions sensibles.\n\nSi ce n'est pas vous, ouvrez Réglages > Sécurité, déconnectez tous les appareils et prévenez votre administrateur.\n\nL'équipe Sentinelle` });
  return { ok: "Téléphone associé. Vous pouvez revenir sur votre ordinateur." };
}
