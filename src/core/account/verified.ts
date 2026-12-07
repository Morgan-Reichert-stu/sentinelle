import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Les actions bancaires sensibles (publier ou déclarer un RIB) exigent une personne dont
 * l'identité est prouvée (étape 4 de la vérification du compte). Renvoie un message de refus, ou null.
 */
export async function requireVerifiedIdentity(memberId: string): Promise<string | null> {
  const { data } = await createAdminClient().from("organization_members").select("identity_verified_at").eq("id", memberId).single();
  return data?.identity_verified_at ? null : "Prouvez d'abord votre identité (Vérifier mon compte) : c'est nécessaire pour publier ou déclarer un RIB.";
}
