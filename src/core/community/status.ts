import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import type { Component, IncidentImpact, IncidentStatus, ReleaseCategory, Audience } from "./shared";

/**
 * Lecture PUBLIQUE de l'état du service et des notes de version (pages /statut et /nouveautes).
 * Passe par la clé publique (anon) et les fonctions security definer de la migration 0035, qui ne renvoient
 * que les colonnes publiques : le site ne peut rien lire d'autre, même par erreur.
 */
let anon: SupabaseClient | null = null;
const publicDb = () =>
  (anon ??= createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } }));

export type PublicIncidentUpdate = { status: IncidentStatus; body: string; created_at: string };
export type PublicIncident = {
  id: string;
  title: string;
  status: IncidentStatus;
  impact: IncidentImpact;
  components: Component[];
  started_at: string;
  resolved_at: string | null;
  postmortem: string | null;
  updates: PublicIncidentUpdate[];
};

/** Incidents en cours et des 90 derniers jours, avec leurs mises à jour (plus récentes d'abord). null = lecture impossible. */
export async function publicIncidents(days = 90): Promise<PublicIncident[] | null> {
  const [inc, upd] = await Promise.all([
    publicDb().rpc("public_incidents", { p_days: days }),
    publicDb().rpc("public_incident_updates", { p_days: days }),
  ]);
  if (inc.error || upd.error) {
    console.error("[statut] lecture impossible", inc.error?.message ?? upd.error?.message);
    return null;
  }
  const byIncident = new Map<string, PublicIncidentUpdate[]>();
  for (const u of (upd.data ?? []) as (PublicIncidentUpdate & { incident_id: string })[]) {
    const list = byIncident.get(u.incident_id) ?? [];
    list.push({ status: u.status, body: u.body, created_at: u.created_at });
    byIncident.set(u.incident_id, list);
  }
  return ((inc.data ?? []) as Omit<PublicIncident, "updates">[]).map((i) => ({ ...i, updates: byIncident.get(i.id) ?? [] }));
}

export type PublicReleaseNote = { id: string; title: string; body: string; category: ReleaseCategory; audience: Audience; published_at: string };

/** Notes de version publiées (plus récentes d'abord). Liste vide si la lecture échoue : la page garde son contenu. */
export async function publicReleaseNotes(limit = 50): Promise<PublicReleaseNote[]> {
  const { data, error } = await publicDb().rpc("public_release_notes", { p_limit: limit });
  if (error) {
    console.error("[nouveautes] lecture impossible", error.message);
    return [];
  }
  return (data ?? []) as PublicReleaseNote[];
}
