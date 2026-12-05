import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * STATUT RÉSEAU DE CHAQUE TIERS — pour l'écran Partenaires.
 *  - fournisseur relié à une entreprise certifiée  -> "member" (niveau, page publique)
 *  - client membre du réseau qui s'appuie sur nous  -> "member"
 *  - invitation en cours                            -> "invited"
 *  - sinon                                          -> "none" (à inviter)
 */
export type NetworkStatus =
  | { state: "member"; level: number; slug: string | null; orgName: string; since: string }
  | { state: "invited"; status: string; email: string; at: string }
  | { state: "none" };

export async function partnerNetworkStatus(organizationId: string) {
  const supabase = await createClient();
  const [{ data: cps }, { data: rels }, { data: invitations }] = await Promise.all([
    supabase.from("counterparties").select("id, kind, siren").eq("organization_id", organizationId),
    supabase.from("org_relationships").select("customer_org_id, supplier_org_id, customer_counterparty_id, created_at").eq("status", "active"),
    supabase.from("network_invitations").select("counterparty_id, email, status, created_at").eq("inviter_org_id", organizationId).order("created_at", { ascending: false }),
  ]);
  const R = rels ?? [];
  const ids = [...new Set(R.flatMap((r) => [r.customer_org_id, r.supplier_org_id]).filter((id) => id !== organizationId))];
  // Lecture système limitée aux champs publics des entreprises reliées
  const { data: orgs } = ids.length
    ? await createAdminClient().from("organizations").select("id, name, siren, certification_level, slug").in("id", ids)
    : { data: [] as { id: string; name: string; siren: string | null; certification_level: number; slug: string | null }[] };
  const orgOf = (id: string) => (orgs ?? []).find((o) => o.id === id);

  const status = new Map<string, NetworkStatus>();
  for (const c of cps ?? []) {
    // Fournisseur : relié explicitement par notre fiche
    const asSupplier = R.find((r) => r.customer_org_id === organizationId && r.customer_counterparty_id === c.id);
    // Client : une entreprise du réseau (même SIREN) nous a relié à sa fiche
    const asCustomer = !asSupplier && c.siren ? R.find((r) => r.supplier_org_id === organizationId && orgOf(r.customer_org_id)?.siren === c.siren) : undefined;
    const rel = asSupplier ?? asCustomer;
    const o = rel ? orgOf(asSupplier ? rel.supplier_org_id : rel.customer_org_id) : undefined;
    if (rel && o) {
      status.set(c.id, { state: "member", level: o.certification_level, slug: o.slug, orgName: o.name, since: rel.created_at });
      continue;
    }
    const inv = (invitations ?? []).find((i) => i.counterparty_id === c.id && ["sent", "opened"].includes(i.status));
    status.set(c.id, inv ? { state: "invited", status: inv.status, email: inv.email, at: inv.created_at } : { state: "none" });
  }

  const suppliers = (cps ?? []).filter((c) => c.kind === "supplier");
  const certifiedSuppliers = suppliers.filter((c) => status.get(c.id)?.state === "member").length;
  return { status, coverage: { certified: certifiedSuppliers, total: suppliers.length } };
}
