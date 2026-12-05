import "server-only";
import { audit } from "@/core/audit/log";
import { channelHash, hashToken, normalizeChannel } from "@/core/network/identity";
import { recomputeLevel } from "@/core/network/registry";
import { resilienceParts } from "@/core/resilience";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * ESPACE PARTENAIRE — cabinets comptables, assureurs, banques.
 * Ce qu'un partenaire voit d'un client (avec son accord uniquement) :
 *   niveau de certification, score de résilience, nombre d'alertes ouvertes
 *   (par gravité), date de la dernière alerte, liens avec ses autres clients.
 * Jamais : contenu des mails, IBAN, montants détaillés, noms des salariés.
 */
export const PARTNER_KINDS = {
  accountant: {
    label: "Cabinet d'expertise comptable", short: "cabinet", clients: "Mes clients",
    pitch: "Équipez votre portefeuille : vos clients sont protégés, et reliés entre eux.",
    registry: "Ordre des experts-comptables", registryHint: "N° d'inscription au tableau de l'Ordre",
    attests: "l'identité de l'entreprise et son dirigeant (lettre de mission)",
  },
  insurer: {
    label: "Assureur ou courtier", short: "assureur", clients: "Mes assurés",
    pitch: "Réduisez les sinistres de fraude de vos assurés professionnels.",
    registry: "ORIAS", registryHint: "N° d'immatriculation ORIAS",
    attests: "l'identité de l'entreprise et son dirigeant (souscription du contrat)",
  },
  bank: {
    label: "Banque", short: "banque", clients: "Mes clients pros",
    pitch: "Certifiez vos clients dès l'ouverture du compte professionnel.",
    registry: "ACPR", registryHint: "Code d'établissement agréé par l'ACPR",
    attests: "l'identité, le dirigeant et l'IBAN du compte ouvert (contrôles d'ouverture de compte)",
  },
} as const;
export type PartnerKind = keyof typeof PARTNER_KINDS;
export const isPartnerKind = (k: string): k is PartnerKind => k in PARTNER_KINDS;

export type PortfolioClient = {
  id: string;
  status: "invited" | "pending" | "active" | "declined" | "revoked";
  companyName: string;
  siren: string | null;
  createdAt: string;
  attested: boolean;
  org: { id: string; name: string; slug: string | null; level: number } | null;
  stats: { score: number; open: number; critical: number; lastAlertAt: string | null; lookalikes: number } | null;
};

export async function portfolio(partnerOrgId: string) {
  const db = createAdminClient();
  const { data: rows } = await db
    .from("partner_portfolios")
    .select("id, status, company_name, siren, client_org_id, created_at, attest_identity")
    .eq("partner_org_id", partnerOrgId)
    .neq("status", "revoked")
    .order("created_at");
  const R = rows ?? [];
  const activeIds = R.filter((r) => r.status === "active" && r.client_org_id).map((r) => r.client_org_id!);

  const [{ data: orgs }, { data: alerts }, { data: rels }] = await Promise.all([
    activeIds.length ? db.from("organizations").select("id, name, slug, certification_level").in("id", activeIds) : Promise.resolve({ data: [] }),
    activeIds.length ? db.from("alerts").select("organization_id, level, status, created_at").in("organization_id", activeIds) : Promise.resolve({ data: [] }),
    activeIds.length ? db.from("org_relationships").select("customer_org_id, supplier_org_id").eq("status", "active").in("customer_org_id", activeIds) : Promise.resolve({ data: [] }),
  ]);
  const scores = new Map<string, Awaited<ReturnType<typeof resilienceParts>>>();
  await Promise.all(activeIds.map(async (id) => scores.set(id, await resilienceParts(db as never, id))));

  const clients: PortfolioClient[] = R.map((r) => {
    const o = (orgs ?? []).find((x) => x.id === r.client_org_id);
    const A = (alerts ?? []).filter((a) => a.organization_id === r.client_org_id);
    const open = A.filter((a) => a.status === "open");
    const sc = r.client_org_id ? scores.get(r.client_org_id) : undefined;
    return {
      id: r.id,
      status: r.status as PortfolioClient["status"],
      companyName: o?.name ?? r.company_name,
      siren: r.siren,
      createdAt: r.created_at,
      attested: r.attest_identity,
      org: r.status === "active" && o ? { id: o.id, name: o.name, slug: o.slug, level: o.certification_level } : null,
      stats:
        r.status === "active" && sc
          ? {
              score: sc.score,
              open: open.length,
              critical: open.filter((a) => a.level === "critical" || a.level === "high").length,
              lastAlertAt: A.map((a) => a.created_at).sort().at(-1) ?? null,
              lookalikes: sc.lookalikes,
            }
          : null,
    };
  });

  // Liens entre clients du portefeuille : le réseau existe dès le premier jour
  const set = new Set(activeIds);
  const links = (rels ?? []).filter((l) => set.has(l.supplier_org_id)).map((l) => ({ from: l.customer_org_id, to: l.supplier_org_id }));

  const active = clients.filter((c) => c.status === "active");
  return {
    clients,
    links,
    totals: {
      active: active.length,
      waiting: clients.filter((c) => c.status === "invited" || c.status === "pending").length,
      certified: active.filter((c) => (c.org?.level ?? 0) >= 2).length,
      openAlerts: active.reduce((s, c) => s + (c.stats?.open ?? 0), 0),
      critical: active.reduce((s, c) => s + (c.stats?.critical ?? 0), 0),
      avgScore: active.length ? Math.round(active.reduce((s, c) => s + (c.stats?.score ?? 0), 0) / active.length) : 0,
    },
  };
}

/** Partenaires qui suivent (ou demandent à suivre) une entreprise : vue côté client. */
export async function partnersOf(clientOrgId: string) {
  const db = createAdminClient();
  const { data: rows } = await db.from("partner_portfolios").select("id, status, partner_org_id, created_at, attest_identity").eq("client_org_id", clientOrgId).in("status", ["pending", "active"]);
  const ids = (rows ?? []).map((r) => r.partner_org_id);
  const { data: orgs } = ids.length ? await db.from("organizations").select("id, name, kind").in("id", ids) : { data: [] };
  return (rows ?? []).map((r) => {
    const o = (orgs ?? []).find((x) => x.id === r.partner_org_id);
    return { id: r.id, status: r.status, createdAt: r.created_at, attested: r.attest_identity, name: o?.name ?? "Un partenaire", kind: (o?.kind ?? "accountant") as PartnerKind };
  });
}

/** Invitation reçue par lien (client sans espace Sentinelle) : informations publiques seulement. */
export async function portfolioInvitation(token: string) {
  const db = createAdminClient();
  const { data: r } = await db.from("partner_portfolios").select("id, status, company_name, siren, email, partner_org_id, attest_identity").eq("token_hash", hashToken(token)).maybeSingle();
  if (!r || r.status !== "invited") return null;
  const { data: p } = await db.from("organizations").select("name, kind").eq("id", r.partner_org_id).single();
  return { id: r.id, companyName: r.company_name, siren: r.siren, email: r.email, attested: r.attest_identity, partnerName: p?.name ?? "Votre partenaire", partnerKind: (p?.kind ?? "accountant") as PartnerKind };
}

/**
 * Le client accepte : le lien devient actif et, si une banque a attesté l'ouverture
 * du compte, ses preuves sont appliquées (SIREN, dirigeant, IBAN vérifiés par la banque).
 */
export async function activatePortfolio(rowId: string, clientOrgId: string, actorUserId: string) {
  const db = createAdminClient();
  const { data: r } = await db.from("partner_portfolios").select("*").eq("id", rowId).single();
  if (!r) return;
  await db.from("partner_portfolios").update({ status: "active", client_org_id: clientOrgId, responded_at: new Date().toISOString(), token_hash: null }).eq("id", rowId);
  if (r.attest_identity) {
    await db.from("organizations").update({ registry_verified: true, representative_verified: true, ...(r.siren ? { siren: r.siren } : {}) }).eq("id", clientOrgId).is("siren", null);
    await db.from("organizations").update({ registry_verified: true, representative_verified: true }).eq("id", clientOrgId);
    if (r.attest_iban) {
      const iban = normalizeChannel("iban", r.attest_iban);
      await db.from("org_channels").upsert(
        { organization_id: clientOrgId, kind: "iban", value: iban, value_hash: channelHash("iban", iban), label: r.attest_iban_bank, status: "verified", proof: "bank_letter", verified_at: new Date().toISOString() },
        { onConflict: "organization_id,kind,value_hash" },
      );
    }
    await recomputeLevel(clientOrgId);
  }
  await audit({ organizationId: clientOrgId, actorUserId, action: "partner.portfolio_accepted", entityType: "partner_portfolio", entityId: rowId, metadata: { attested: r.attest_identity } });
}
