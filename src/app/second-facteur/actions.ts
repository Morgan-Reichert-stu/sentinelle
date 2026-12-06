"use server";

import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { audit } from "@/core/audit/log";
import { finishAuthentication, finishRegistration, startAuthentication, startRegistration } from "@/core/auth/passkeys";
import { secondFactorVerified } from "@/core/auth/second-factor";
import { getSessionWithoutSecondFactor } from "@/core/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

/** Actions de l'écran « clé d'accès ». La personne est connectée, mais n'a pas forcément encore présenté sa clé. */
async function who() {
  const s = await getSessionWithoutSecondFactor();
  return { userId: s.userId, email: s.email, fullName: s.member.fullName, organizationId: s.organization.id };
}

export async function beginPasskeyRegistration() {
  return startRegistration(await who());
}
export async function completePasskeyRegistration(response: RegistrationResponseJSON, label: string) {
  return finishRegistration(await who(), response, String(label ?? ""));
}
export async function beginPasskeyCheck() {
  return startAuthentication(await who());
}
export async function completePasskeyCheck(response: AuthenticationResponseJSON) {
  return finishAuthentication(await who(), response);
}

/** Supprimer une clé : seulement après avoir présenté une clé dans cette session, et jamais la dernière. */
export async function removePasskey(id: string) {
  const w = await who();
  if (!(await secondFactorVerified(w.userId))) return { error: "Vérifiez d'abord votre clé d'accès." };
  const db = createAdminClient();
  const { count } = await db.from("member_passkeys").select("id", { count: "exact", head: true }).eq("user_id", w.userId);
  if ((count ?? 0) <= 1) return { error: "Gardez au moins une clé d'accès : ajoutez-en une autre avant de supprimer celle-ci." };
  await db.from("member_passkeys").delete().eq("id", String(id)).eq("user_id", w.userId);
  await audit({ organizationId: w.organizationId, actorUserId: w.userId, action: "auth.passkey_removed" });
  return { ok: "Clé supprimée." };
}
