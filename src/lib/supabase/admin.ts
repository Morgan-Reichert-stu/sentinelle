import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Client "service_role" : CONTOURNE la RLS.
 * Réservé aux traitements système (orchestrateur IA, tâches de fond).
 * Règle d'or : toute requête faite avec ce client DOIT filtrer par organization_id.
 * Ne l'utilisez pas directement dans les modules : passez par `src/ai/core/context.ts`.
 */
let admin: ReturnType<typeof createClient<Database>> | null = null;

export function createAdminClient() {
  admin ??= createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return admin;
}
