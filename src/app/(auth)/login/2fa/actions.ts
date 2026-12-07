"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { audit } from "@/core/audit/log";
import { isLimited, TOO_MANY } from "@/core/security/rate-limit";
import { safeNext } from "@/lib/safe-next";

/** Deuxième étape de connexion : le code à 6 chiffres de l'application d'authentification. */
export type TotpState = { error?: string } | undefined;

const nextOf = (n: FormDataEntryValue | null) => safeNext(typeof n === "string" ? n : null);

export async function verifyTotpLogin(_: TotpState, form: FormData): Promise<TotpState> {
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "Le code contient 6 chiffres." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (await isLimited("totpUser", user.id)) return { error: TOO_MANY };
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.[0];
  if (!factor) redirect(nextOf(form.get("next")));
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) return { error: "Code incorrect. Vérifiez l'heure de votre téléphone et utilisez le code affiché en ce moment." };
  const { data: m } = await supabase.from("organization_members").select("organization_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (m) await audit({ organizationId: m.organization_id, actorUserId: user.id, action: "auth.mfa_verified" });
  redirect(nextOf(form.get("next")));
}

/** Plus d'accès à l'application d'authentification : on se déconnecte et on contacte un administrateur. */
export async function cancelTotpLogin() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
