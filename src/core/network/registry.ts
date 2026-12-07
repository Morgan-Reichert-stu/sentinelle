import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { maskIban } from "@/lib/iban";

/**
 * Lecture CONTRÔLÉE des pages entreprise du réseau.
 * Utilise le client système, donc chaque fonction choisit explicitement les
 * champs exposés : jamais d'IBAN complet, jamais la liste des clients d'un tiers.
 */
export type PartnerProfile = {
  id: string;
  slug: string | null;
  name: string;
  siren: string | null;
  address: string | null;
  level: number;
  description: string | null;
  website: string | null;
  paymentTerms: string | null;
  securityPolicy: string | null;
  representativeVerified: boolean;
  domains: string[];
  ibans: { masked: string; last4: string; verifiedAt: string | null; bank: string | null }[];
  contacts: { name: string | null; role: string | null; phone: string }[];
};

export async function partnerProfile(orgId: string): Promise<PartnerProfile | null> {
  const db = createAdminClient();
  const [{ data: org }, { data: channels }] = await Promise.all([
    db.from("organizations").select("id, slug, name, siren, address, certification_level, description, website, payment_terms, security_policy, representative_verified").eq("id", orgId).maybeSingle(),
    db.from("org_channels").select("kind, value, label, contact_name, verified_at").eq("organization_id", orgId).eq("status", "verified"),
  ]);
  if (!org) return null;
  const ch = channels ?? [];
  return {
    id: org.id,
    slug: org.slug,
    name: org.name,
    siren: org.siren,
    address: org.address,
    level: org.certification_level,
    description: org.description,
    website: org.website,
    paymentTerms: org.payment_terms,
    securityPolicy: org.security_policy,
    representativeVerified: org.representative_verified,
    domains: ch.filter((c) => c.kind === "domain").map((c) => c.value),
    ibans: ch.filter((c) => c.kind === "iban").map((c) => ({ masked: maskIban(c.value), last4: c.value.slice(-4), verifiedAt: c.verified_at, bank: c.label })),
    contacts: ch.filter((c) => c.kind === "contact").map((c) => ({ name: c.contact_name, role: c.label, phone: c.value })),
  };
}

/** Le partenaire du réseau relié à une fiche tiers d'un client (relation active). */
export async function partnerForCounterparty(customerOrgId: string, counterpartyId: string) {
  const { data } = await createAdminClient()
    .from("org_relationships")
    .select("supplier_org_id")
    .eq("customer_org_id", customerOrgId)
    .eq("customer_counterparty_id", counterpartyId)
    .eq("status", "active")
    .maybeSingle();
  return data?.supplier_org_id ?? null;
}

export async function partnerBySlug(slug: string) {
  const { data } = await createAdminClient().from("organizations").select("id").eq("slug", slug).maybeSingle();
  return data ? partnerProfile(data.id) : null;
}

/**
 * Recalcule le niveau de certification à partir des preuves.
 * Niveau 1 : SIREN au registre ET lien personne ⇄ entreprise PROUVÉ (délégation du dirigeant, courrier au siège,
 * ou nom trouvé au registre + identité prouvée par une méthode réelle : voir linkCounts). Un nom trouvé au
 * registre seul n'est qu'une déclaration : le registre est public.
 * Démo : une entreprise réelle (SIREN hors jeu fictif) reste au niveau 0, les preuves y étant simulées.
 */
export async function recomputeLevel(orgId: string) {
  const db = createAdminClient();
  const [{ data: org }, { data: channels }, { data: links }] = await Promise.all([
    db.from("organizations").select("siren, registry_verified, representative_verified").eq("id", orgId).single(),
    db.from("org_channels").select("kind").eq("organization_id", orgId).eq("status", "verified"),
    db
      .from("organization_members")
      .select("org_link_method, org_link_verified_at, identity_method, identity_verified_at")
      .eq("organization_id", orgId)
      .eq("is_active", true)
      .in("role", ["owner", "admin"])
      .not("org_link_verified_at", "is", null),
  ]);
  if (!org) return 0;
  const { env } = await import("@/lib/env");
  const { isDemoSiren, linkCounts } = await import("./trust-rules");
  const demoCompany = isDemoSiren(org.siren);
  const linked = (links ?? []).some((m) => linkCounts(m, demoCompany));
  const has = (k: string) => (channels ?? []).some((c) => c.kind === k);
  let level = 0;
  if (org.registry_verified && org.siren && (linked || org.representative_verified)) level = 1;
  if (env.DEMO_MODE && !demoCompany) level = 0;
  if (level === 1 && has("domain")) level = 2;
  if (level === 2 && has("iban")) level = 3;
  if (level === 3 && org.representative_verified) level = 4;
  await db.from("organizations").update({ certification_level: level }).eq("id", orgId);
  return level;
}
