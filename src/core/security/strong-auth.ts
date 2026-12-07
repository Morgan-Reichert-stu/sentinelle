import "server-only";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Session } from "@/core/auth/session";
import type { Role } from "@/core/auth/permissions";

/**
 * DOUBLE AUTHENTIFICATION (application d'authentification, code TOTP, via Supabase Auth MFA).
 * - Obligatoire pour les rôles qui touchent aux paiements (hors instance de démo, où les comptes sont partagés).
 * - Dès qu'une personne l'a activée, chaque connexion la demande (niveau « aal2 »), démo comprise.
 */
export const STRONG_AUTH_ROLES: readonly Role[] = ["owner", "admin", "manager", "accountant"];

export async function assuranceLevel() {
  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return { current: data?.currentLevel ?? "aal1", next: data?.nextLevel ?? "aal1" };
}

/** Renvoie un message de refus, ou null si la connexion est assez forte pour une action bancaire. */
export async function requireStrongAuth(session: Session): Promise<string | null> {
  const { current, next } = await assuranceLevel();
  if (current === "aal2") return null;
  if (next === "aal2") return "Confirmez d'abord votre code de double authentification (reconnectez-vous).";
  if (env.DEMO_MODE || !STRONG_AUTH_ROLES.includes(session.member.role)) return null;
  return "Activez la double authentification (Réglages > Sécurité) : elle est obligatoire pour les actions bancaires.";
}
