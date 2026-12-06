"use server";

import { headers } from "next/headers";
import { subscribe } from "@/core/newsletter/newsletter";
import { createClient } from "@/lib/supabase/server";

export type SubscribeState = { ok: boolean; error?: string } | null;

/**
 * Limite en mémoire (par instance) : 5 inscriptions par IP toutes les 10 minutes.
 * Suffisant pour la démo ; en production, limiteur partagé (voir docs/DATABASE.md §9).
 */
const hits = new Map<string, { n: number; at: number }>();
function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.at > 10 * 60_000) {
    hits.set(ip, { n: 1, at: now });
    if (hits.size > 5000) hits.clear();
    return false;
  }
  return ++h.n > 5;
}

/**
 * Inscription à la lettre mensuelle. Publique (pas de connexion requise).
 * Si la personne est connectée, l'inscription est rattachée à son entreprise (source « console »).
 */
export async function subscribeNewsletter(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  if (limited(ip)) return { ok: false, error: "Trop de tentatives, réessayez dans quelques minutes." };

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
