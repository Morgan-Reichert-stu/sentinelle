"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { revokeDevice } from "@/core/security/devices";
import { sendMail } from "@/core/security/mailer";
import { isLimited, TOO_MANY } from "@/core/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** RÉGLAGES > SÉCURITÉ : double authentification, appareils connectés, déconnexion partout. */
export type MfaState = { error?: string; ok?: string; factorId?: string; qr?: string; secret?: string } | undefined;
const PATH = "/settings/securite";

/** 1. Activer : Supabase crée le secret ; on affiche le QR code à scanner. */
export async function startTotp(): Promise<MfaState> {
  const supabase = await createClient();
  // Simple compte connecté suffit : un membre de l'équipe Sentinelle n'a pas forcément d'entreprise (/admin/activer).
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  // Une tentative abandonnée laisse un facteur non vérifié : on le retire avant d'en créer un autre
  const { data: list } = await supabase.auth.mfa.listFactors();
  for (const f of list?.all ?? []) if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Sentinelle ${new Date().toISOString().slice(0, 16)}` });
  if (error || !data) return { error: "Activation impossible pour le moment. Réessayez." };
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** Compte qui active sa double authentification : avec ou sans entreprise (équipe Sentinelle). */
async function totpAccount(): Promise<{ userId: string; email: string; organizationId: string | null }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: m } = await supabase.from("organization_members").select("organization_id").eq("user_id", user.id).eq("is_active", true).order("created_at").limit(1).maybeSingle();
  return { userId: user.id, email: user.email ?? "", organizationId: m?.organization_id ?? null };
}

/** 2. Confirmer avec le premier code : la session passe au niveau « aal2 ». */
export async function confirmTotp(_: MfaState, form: FormData): Promise<MfaState> {
  const session = await totpAccount();
  const factorId = z.uuid().safeParse(form.get("factorId"));
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!factorId.success) return { error: "Recommencez l'activation." };
  if (!/^\d{6}$/.test(code)) return { error: "Le code contient 6 chiffres.", factorId: factorId.data, qr: String(form.get("qr") ?? ""), secret: String(form.get("secret") ?? "") };
  if (await isLimited("totpUser", session.userId)) return { error: TOO_MANY };
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factorId.data, code });
  if (error) return { error: "Code incorrect. Vérifiez que l'heure de votre téléphone est automatique, puis saisissez le code affiché maintenant.", factorId: factorId.data, qr: String(form.get("qr") ?? ""), secret: String(form.get("secret") ?? "") };
  if (session.organizationId) await audit({ organizationId: session.organizationId, actorUserId: session.userId, action: "auth.mfa_enabled" });
  await sendMail({ to: session.email, subject: "Double authentification activée", text: `Bonjour,\n\nLa double authentification vient d'être activée sur votre compte Sentinelle. Chaque connexion demandera désormais le code de votre application.\n\nSi ce n'est pas vous, prévenez immédiatement l'administrateur de votre entreprise (ou l'équipe Sentinelle).\n\nL'équipe Sentinelle` });
  revalidatePath(PATH);
  return { ok: "Double authentification activée. Elle sera demandée à chaque connexion." };
}

/** Désactiver : possible seulement avec une session déjà confirmée par le code (aal2), et signalé par mail. */
export async function removeTotp(form: FormData) {
  const session = await getSession();
  const factorId = z.uuid().parse(form.get("factorId"));
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) redirect(`${PATH}?erreur=aal2`);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "auth.mfa_disabled" });
  await sendMail({ to: session.email, subject: "Double authentification désactivée", text: `Bonjour,\n\nLa double authentification a été désactivée sur votre compte Sentinelle.\n\nSi ce n'est pas vous, reconnectez-vous, réactivez-la et prévenez l'administrateur de votre entreprise.\n\nL'équipe Sentinelle` });
  revalidatePath(PATH);
}

export async function revokeDeviceAction(form: FormData) {
  const session = await getSession();
  const id = z.uuid().parse(form.get("id"));
  if (await revokeDevice(session.userId, id)) await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "auth.device_revoked", entityType: "device", entityId: id });
  revalidatePath(PATH);
}

/** Déconnecter tous les appareils (y compris celui-ci) : toutes les sessions sont supprimées. */
export async function signOutEverywhere() {
  const session = await getSession();
  const supabase = await createClient();
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "auth.signed_out_everywhere" });
  await createAdminClient().from("user_devices").update({ revoked_at: new Date().toISOString(), trusted_phone: false, session_id: null }).eq("user_id", session.userId).is("revoked_at", null);
  await supabase.auth.signOut({ scope: "global" });
  redirect("/login");
}

/** Téléphone de confiance : QR code à scanner avec le téléphone, connecté au même compte. */
export async function startPhoneLink(): Promise<{ error?: string; id?: string; url?: string; svg?: string }> {
  const s = await getSession();
  if (await isLimited("deviceLinkUser", s.userId)) return { error: TOO_MANY };
  const { createPhoneLink } = await import("@/core/security/phone-link");
  return createPhoneLink(s.userId, s.member.id);
}

export async function phoneLinkDone(id: string): Promise<"pending" | "linked" | "expired" | "unknown"> {
  const s = await getSession();
  const { phoneLinkStatus } = await import("@/core/security/phone-link");
  const st = await phoneLinkStatus(s.userId, id);
  if (st === "linked") revalidatePath(PATH);
  return st;
}
