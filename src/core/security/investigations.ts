import "server-only";
import { simSwapCheck } from "@/core/lookups/sim-swap";
import { createClient } from "@/lib/supabase/server";
import type { InvestigationView } from "@/components/security/investigation-panel";

/** Dernière enquête par entité (mail, paiement…), avec étapes, alerte et contact de rappel. */
export async function latestInvestigations(entityType: string, entityIds: string[]) {
  const supabase = await createClient();
  if (!entityIds.length) return new Map<string, InvestigationView>();
  const { data } = await supabase
    .from("investigations")
    .select("id, entity_id, risk_level, risk_score, novelty, pressure, stakes, summary, recommendation, started_at, investigation_steps(id, label, outcome), alerts(id, status, callback_contact_id, contacts(full_name, phone))")
    .eq("entity_type", entityType)
    .in("entity_id", entityIds)
    .eq("status", "completed")
    .order("started_at", { ascending: false });

  const map = new Map<string, InvestigationView>();
  for (const row of data ?? []) {
    if (!row.entity_id || map.has(row.entity_id)) continue;
    const alert = row.alerts?.[0];
    map.set(row.entity_id, {
      id: row.id,
      risk_level: row.risk_level,
      risk_score: row.risk_score,
      novelty: row.novelty,
      pressure: row.pressure,
      stakes: row.stakes,
      summary: row.summary,
      recommendation: row.recommendation,
      steps: [...(row.investigation_steps ?? [])].sort((a, b) => a.id - b.id),
      alert: alert ? { id: alert.id, status: alert.status } : null,
      callback: alert?.contacts ? { full_name: alert.contacts.full_name, phone: alert.contacts.phone, sim: await simSwapCheck(alert.contacts.phone) } : null,
    });
  }
  return map;
}
