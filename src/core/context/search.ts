import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type ContextHit = { id: string; dimension: string; key: string; title: string; body: string; source: string; rank: number };

/** Recherche dans les fiches d'UNE entreprise (côté serveur, toujours filtrée par entreprise). */
export async function searchClientContext(organizationId: string, query: string, limit = 5): Promise<ContextHit[]> {
  const q = query.trim().slice(0, 300);
  if (!q) return [];
  const { data, error } = await createAdminClient().rpc("search_org_context", { p_org: organizationId, p_query: q, p_limit: limit });
  if (error) throw new Error(`Recherche dans le contexte impossible : ${error.message}`);
  return (data ?? []) as ContextHit[];
}
