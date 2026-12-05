import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * INDICATEURS — calculés à partir des données réelles de la base.
 *  - Base de menaces (partagée) : uniquement des agrégats, jamais une valeur ni une empreinte.
 *  - Protection de l'entreprise : ses alertes, virements, partenaires.
 */
const DAY = 86_400_000;
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export async function threatKpis(organizationId: string, days = 30) {
  const admin = createAdminClient();
  const supabase = await createClient();
  const now = Date.now();
  const since = new Date(now - days * DAY);
  const prevSince = new Date(now - 2 * days * DAY);

  const [{ data: entries }, { data: reports }, { data: disputes }, { data: alerts }, { data: rels }, { data: suppliers }] = await Promise.all([
    admin.from("reputation_entries").select("kind, status, category, first_seen, fraud_reports"),
    admin.from("reputation_reports").select("entry_id, verdict, created_at"),
    admin.from("reputation_disputes").select("status, created_at"),
    supabase.from("alerts").select("id, status, entity_type, entity_id, created_at, resolved_at").eq("organization_id", organizationId),
    supabase.from("org_relationships").select("customer_counterparty_id").eq("customer_org_id", organizationId).eq("status", "active"),
    supabase.from("counterparties").select("id").eq("organization_id", organizationId).eq("kind", "supplier"),
  ]);
  const E = entries ?? [];
  const known = E.filter((e) => e.status !== "greenlisted");

  // Nouvelles menaces par jour (série continue sur la période, jours vides = 0)
  const perDay: { date: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * DAY);
    const key = d.toISOString().slice(0, 10);
    perDay.push({ date: key, count: 0 });
  }
  for (const e of known) {
    const key = e.first_seen.slice(0, 10);
    const slot = perDay.find((p) => p.date === key);
    if (slot) slot.count += 1;
  }
  const recent = known.filter((e) => new Date(e.first_seen) >= since).length;
  const previous = known.filter((e) => new Date(e.first_seen) >= prevSince && new Date(e.first_seen) < since).length;

  const byCategory = Object.entries(
    known.reduce<Record<string, number>>((acc, e) => ((acc[e.category ?? "other"] = (acc[e.category ?? "other"] ?? 0) + 1), acc), {}),
  )
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
  const byKind = Object.entries(known.reduce<Record<string, number>>((acc, e) => ((acc[e.kind] = (acc[e.kind] ?? 0) + 1), acc), {}))
    .map(([kind, count]) => ({ kind, count }))
    .sort((a, b) => b.count - a.count);

  // Délai de confirmation : entre le 1er signalement et le 2e signalement « fraude » (confirmation par le réseau)
  const byEntry = new Map<string, number[]>();
  for (const r of reports ?? []) if (r.verdict === "fraud") byEntry.set(r.entry_id, [...(byEntry.get(r.entry_id) ?? []), new Date(r.created_at).getTime()]);
  const confirmHours = [...byEntry.values()].filter((ts) => ts.length >= 2).map((ts) => (ts.sort((a, b) => a - b)[1] - ts[0]) / 3_600_000);

  // Protection de l'entreprise
  const A = alerts ?? [];
  const treated = A.filter((a) => a.status !== "open");
  const falseAlerts = treated.filter((a) => a.status === "legit").length;
  const handleHours = treated.filter((a) => a.resolved_at).map((a) => (new Date(a.resolved_at!).getTime() - new Date(a.created_at).getTime()) / 3_600_000);
  const paymentIds = A.filter((a) => a.entity_type === "payment" && a.entity_id).map((a) => a.entity_id!);
  const { data: pays } = paymentIds.length ? await supabase.from("payments").select("amount").in("id", paymentIds) : { data: [] as { amount: number }[] };
  const linked = new Set((rels ?? []).map((r) => r.customer_counterparty_id));
  const sup = suppliers ?? [];

  const D = disputes ?? [];
  return {
    period: days,
    threats: {
      confirmed: E.filter((e) => e.status === "blacklisted").length,
      reported: E.filter((e) => e.status === "suspect").length,
      recent,
      previous,
      perDay,
      byCategory,
      byKind,
      medianConfirmHours: median(confirmHours),
    },
    disputes: { total: D.length, open: D.filter((d) => d.status === "open").length, accepted: D.filter((d) => d.status === "accepted").length },
    company: {
      alertsTotal: A.length,
      alertsRecent: A.filter((a) => new Date(a.created_at) >= since).length,
      open: A.filter((a) => a.status === "open").length,
      falseAlertRate: treated.length ? falseAlerts / treated.length : null,
      medianHandleHours: median(handleHours),
      protectedAmount: (pays ?? []).reduce((s, p) => s + Number(p.amount), 0),
      coverage: sup.length ? sup.filter((s) => linked.has(s.id)).length / sup.length : 0,
    },
  };
}
