import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * RENDRE VISIBLE CE QUI NE S'EST PAS PRODUIT.
 * La prévention est invisible : on montre l'argent protégé (fraudes confirmées,
 * montant en jeu de l'alerte) et le travail fait en silence cette semaine.
 *
 * Requêtes bornées : les nombres sont des comptages (count, sans charger les lignes) ;
 * les sommes lisent seulement la colonne du montant, par pages de 1 000 lignes
 * (PostgREST plafonne chaque réponse à 1 000 lignes : un simple .limit(10000) serait tronqué).
 * Au-delà de MAX_PAGES pages, la somme est partielle (plancher) : à remplacer par un agrégat SQL
 * (fonction RPC) si une entreprise dépasse un jour 20 000 alertes.
 */
const PAGE = 1000;
const MAX_PAGES = 20;

type Db = Awaited<ReturnType<typeof createClient>>;

async function sumAtStake(db: Db, organizationId: string, status: "fraud" | "open", resolvedSince?: string): Promise<number> {
  let total = 0;
  for (let page = 0; page < MAX_PAGES; page++) {
    let q = db
      .from("alerts")
      .select("amount_at_stake")
      .eq("organization_id", organizationId)
      .eq("status", status)
      .not("amount_at_stake", "is", null);
    if (resolvedSince) q = q.gte("resolved_at", resolvedSince);
    const { data, error } = await q.order("id").range(page * PAGE, page * PAGE + PAGE - 1);
    if (error || !data) break;
    total += data.reduce((s, a) => s + Number(a.amount_at_stake ?? 0), 0);
    if (data.length < PAGE) break;
  }
  return total;
}

export async function protectionSummary(organizationId: string) {
  const db = await createClient();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const count = { count: "exact" as const, head: true };
  const alerts = (status: "fraud" | "open") => db.from("alerts").select("id", count).eq("organization_id", organizationId).eq("status", status);
  const investigations = (entity: string) =>
    db.from("investigations").select("id", count).eq("organization_id", organizationId).eq("status", "completed").eq("entity_type", entity).gte("started_at", weekAgo);
  const [protectedAmount, atStake, weekProtected, frauds, open, weekFrauds, weekAlerts, emails, payments, ibans, invoices] = await Promise.all([
    sumAtStake(db, organizationId, "fraud"),
    sumAtStake(db, organizationId, "open"),
    sumAtStake(db, organizationId, "fraud", weekAgo),
    alerts("fraud"),
    alerts("open"),
    alerts("fraud").gte("resolved_at", weekAgo),
    db.from("alerts").select("id", count).eq("organization_id", organizationId).gte("created_at", weekAgo),
    investigations("email"),
    investigations("payment"),
    investigations("bank_account"),
    investigations("invoice"),
  ]);
  return {
    protectedAmount,
    fraudsStopped: frauds.count ?? 0,
    atStake,
    openCount: open.count ?? 0,
    week: {
      emails: emails.count ?? 0,
      payments: payments.count ?? 0,
      ibans: ibans.count ?? 0,
      invoices: invoices.count ?? 0,
      alerts: weekAlerts.count ?? 0,
      fraudsStopped: weekFrauds.count ?? 0,
      protectedAmount: weekProtected,
    },
  };
}
