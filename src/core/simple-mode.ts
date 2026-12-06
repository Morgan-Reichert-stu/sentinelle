import "server-only";
import { cache } from "react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";

/**
 * MODE TPE (automatique) : une entreprise de moins de 10 personnes voit l'essentiel.
 * Règles détaillées, API, organigramme, destinataires par catégorie, connecteurs CRM/RH
 * et indicateurs sont rangés dans des sections « avancé » repliées : rien n'est supprimé.
 * Les partenaires (cabinets, assureurs, banques) gardent toujours la vue complète.
 */
export const SMALL_BUSINESS_MAX = 10;

export const getSimpleMode = cache(async () => {
  const session = await getSession();
  const supabase = await createClient();
  const { count } = await supabase.from("organization_members").select("*", { count: "exact", head: true }).eq("organization_id", session.organization.id).eq("is_active", true);
  const headcount = count ?? 1;
  const small = session.organization.kind === "company" && headcount < SMALL_BUSINESS_MAX;
  return { headcount, simple: small };
});
