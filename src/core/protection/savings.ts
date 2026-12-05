import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * RENDRE VISIBLE CE QUI NE S'EST PAS PRODUIT.
 * La prévention est invisible : on montre l'argent protégé (fraudes confirmées,
 * montant en jeu de l'alerte) et le travail fait en silence cette semaine.
 */
export async function protectionSummary(organizationId: string) {
  const db = await createClient();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [{ data: alerts }, { data: invs }] = await Promise.all([
    db.from("alerts").select("status, amount_at_stake, created_at, resolved_at").eq("organization_id", organizationId),
    db.from("investigations").select("entity_type").eq("organization_id", organizationId).eq("status", "completed").gte("started_at", weekAgo),
  ]);
  const all = alerts ?? [];
  const sum = (xs: typeof all) => xs.reduce((s, a) => s + Number(a.amount_at_stake ?? 0), 0);
  const frauds = all.filter((a) => a.status === "fraud");
  const open = all.filter((a) => a.status === "open");
  const inWeek = (d: string | null) => !!d && d >= weekAgo;
  const by = (t: string) => (invs ?? []).filter((i) => i.entity_type === t).length;
  const weekFrauds = frauds.filter((a) => inWeek(a.resolved_at));
  return {
    protectedAmount: sum(frauds),
    fraudsStopped: frauds.length,
    atStake: sum(open),
    openCount: open.length,
    week: {
      emails: by("email"),
      payments: by("payment"),
      ibans: by("bank_account"),
      invoices: by("invoice"),
      alerts: all.filter((a) => inWeek(a.created_at)).length,
      fraudsStopped: weekFrauds.length,
      protectedAmount: sum(weekFrauds),
    },
  };
}
