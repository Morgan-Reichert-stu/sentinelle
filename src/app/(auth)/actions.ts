"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string } | undefined;

const loginSchema = z.object({
  email: z.email("Adresse email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
  next: z.string().optional(),
});

/** N'autorise que les redirections internes (évite les redirections ouvertes). */
function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  // Message volontairement générique : ne révèle pas si le compte existe.
  if (error) return { error: "Email ou mot de passe incorrect." };

  redirect(safeNext(parsed.data.next));
}

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Indiquez votre nom").max(120),
  companyName: z.string().trim().min(2, "Indiquez le nom de l'entreprise").max(200),
  email: z.email("Adresse email invalide"),
  password: z
    .string()
    .min(12, "12 caractères minimum")
    .regex(/[A-Z]/, "Au moins une majuscule")
    .regex(/[0-9]/, "Au moins un chiffre"),
  siren: z.string().trim().optional(),
  invite: z.string().trim().optional(),
});

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { fullName, companyName, email, password, siren, invite } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) return { error: error.message };
  if (!data.session) {
    return { error: "Compte créé : confirmez votre adresse email puis connectez-vous." };
  }

  const { data: orgId, error: orgError } = await supabase.rpc("create_organization", {
    org_name: companyName,
    owner_name: fullName,
  });
  if (orgError || !orgId) return { error: `Création de l'entreprise impossible : ${orgError?.message}` };

  // Invitation au Réseau Sentinelle : SIREN pré-rempli + relation avec l'invitant
  if (invite) {
    const { isValidSiren } = await import("@/core/network/identity");
    const { acceptInvitation } = await import("@/core/network/invitations");
    if (siren && isValidSiren(siren)) {
      const { createAdminClient } = await import("@/lib/supabase/admin");
      await createAdminClient().from("organizations").update({ siren }).eq("id", orgId).is("siren", null);
    }
    try {
      await acceptInvitation(invite, orgId, data.user!.id);
    } catch {
      // L'entreprise est créée ; l'invitation (expirée ?) n'a simplement pas pu être liée.
    }
    redirect("/reseau/certification?welcome=1");
  }

  redirect("/");
}

const orgSchema = z.object({
  companyName: z.string().trim().min(2, "Indiquez le nom de l'entreprise").max(200),
  fullName: z.string().trim().min(2, "Indiquez votre nom").max(120),
});

export async function createOrganization(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = orgSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_organization", {
    org_name: parsed.data.companyName,
    owner_name: parsed.data.fullName,
  });
  if (error) return { error: error.message };
  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * DÉMO UNIQUEMENT (DEMO_MODE=true) : bascule entre les comptes de démonstration
 * pour jouer successivement le client et le partenaire.
 */
export async function switchDemoAccount(formData: FormData) {
  const { env } = await import("@/lib/env");
  if (!env.DEMO_MODE) throw new Error("Bascule de compte désactivée.");
  const { DEMO_ACCOUNTS, DEMO_PASSWORD } = await import("@/core/demo/accounts");
  const account = DEMO_ACCOUNTS.find((a) => a.key === formData.get("account"));
  if (!account) throw new Error("Compte de démo inconnu.");
  const next = String(formData.get("next") ?? "/");

  const supabase = await createClient();
  await supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithPassword({ email: account.email, password: DEMO_PASSWORD });
  if (error) throw new Error("Compte de démo introuvable : lancez `pnpm seed`.");
  redirect(safeNext(next));
}
