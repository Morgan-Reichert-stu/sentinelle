"use server";

import { subscribe } from "@/core/newsletter/newsletter";
import { createClient } from "@/lib/supabase/server";
import { limitByIp } from "@/core/security/rate-limit";

export type SubscribeState = { ok: boolean; error?: string } | null;

/**
 * Inscription à la lettre mensuelle. Publique (pas de connexion requise).
 * Si la personne est connectée, l'inscription est rattachée à son entreprise (source « console »).
 */
export async function subscribeNewsletter(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  // Limite partagée en base (5 inscriptions par IP toutes les 10 minutes)
  if (await limitByIp("newsletterIp")) return { ok: false, error: "Trop de tentatives, réessayez dans quelques minutes." };

  const email = String(formData.get("email") ?? "").slice(0, 254);

  // Connecté ? On rattache l'inscription à l'entreprise (lecture soumise à la RLS).
  let organizationId: string | undefined;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const { data: m } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    organizationId = m?.organization_id ?? undefined;
  }

  const res = await subscribe(email, { organizationId, source: organizationId ? "console" : "public" });
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}
