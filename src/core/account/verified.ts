import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Les actions bancaires sensibles (publier ou déclarer un RIB) exigent une personne dont l'identité est
 * attestée par le partenaire agréé qui a inscrit l'entreprise (banque, cabinet, assureur). Renvoie un message de refus, ou null.
 */
export async function requireVerifiedIdentity(memberId: string): Promise<string | null> {
  const { data } = await createAdminClient().from("organization_members").select("identity_verified_at").eq("id", memberId).single();
  return data?.identity_verified_at ? null : "Seule une personne dont l'identité est attestée par le partenaire qui a inscrit l'entreprise (banque, cabinet, assureur) peut publier ou déclarer un RIB. Demandez-le au dirigeant de votre espace.";
}
