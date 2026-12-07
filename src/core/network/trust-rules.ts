import "server-only";
import { levenshtein } from "@/ai/tools/lib/strings";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * RÈGLES DE CONFIANCE communes au calcul du niveau et à la preuve de domaine.
 *
 * 1. Lien personne ⇄ entreprise : seules les preuves réelles comptent (attestation du partenaire agréé qui a
 *    inscrit l'entreprise ; anciens comptes : délégation validée par le dirigeant, ou nom trouvé au registre
 *    + identité attestée par un partenaire agréé).
 * 2. Domaine : un domaine trop jeune, ou qui imite un domaine déjà certifié par une autre entreprise,
 *    ne donne jamais le niveau 2 (c'est exactement le profil d'un domaine sosie).
 */

/** Âge minimal d'un domaine pour être certifié. */
export const MIN_DOMAIN_AGE_DAYS = 90;

export type DomainRefusal = { error: string; code: "too_young" | "lookalike" | "taken" };

/**
 * Le domaine peut-il être certifié pour cette entreprise ?
 * - pris par une autre entreprise (déjà certifié) → refusé ;
 * - sosie (distance d'édition ≤ 2) d'un domaine certifié par une autre entreprise → refusé ;
 * - créé il y a moins de 90 jours (RDAP) → refusé. Âge inconnu (registre muet) : accepté, l'audit le note.
 */
export async function domainCertificationRefusal(orgId: string, domain: string): Promise<DomainRefusal | null> {
  const d = domain.toLowerCase();
  const { data: others } = await createAdminClient().from("org_channels").select("value").eq("kind", "domain").eq("status", "verified").neq("organization_id", orgId).limit(5000);
  for (const o of others ?? []) {
    const v = o.value.toLowerCase();
    if (v === d) return { code: "taken", error: "Ce domaine est déjà certifié par une autre entreprise. Contactez-nous pour une contestation." };
    if (Math.abs(v.length - d.length) <= 2 && levenshtein(v, d) <= 2) {
      return { code: "lookalike", error: `Ce domaine ressemble trop à ${v}, déjà certifié par une autre entreprise. Il ne peut pas être certifié. Contactez-nous si c'est une erreur.` };
    }
  }
  const { domainAge } = await import("@/core/lookups/domain-age");
  const age = await domainAge(d);
  if (age && age.days < MIN_DOMAIN_AGE_DAYS) {
    return { code: "too_young", error: `Ce domaine a été créé il y a ${age.days} jour${age.days > 1 ? "s" : ""}. Un domaine doit avoir au moins ${MIN_DOMAIN_AGE_DAYS} jours pour être certifié.` };
  }
  return null;
}

/** Un lien personne ⇄ entreprise compte-t-il pour le niveau 1 ? */
export function linkCounts(
  m: { org_link_method: string | null; org_link_verified_at: string | null; identity_method: string | null; identity_verified_at: string | null },
): boolean {
  if (!m.org_link_verified_at) return false;
  // Attesté par le partenaire agréé (banque, cabinet, assureur) qui a inscrit l'entreprise
  if (m.org_link_method === "partner") return true;
  // Anciens comptes : délégation validée par le dirigeant
  if (m.org_link_method === "delegation") return true;
  // Nom trouvé au registre : le registre est public, ce n'est qu'une DÉCLARATION. Elle ne compte que si
  // l'identité de la personne a été attestée par un partenaire agréé.
  return m.org_link_method === "registry" && !!m.identity_verified_at && m.identity_method === "partner";
}
