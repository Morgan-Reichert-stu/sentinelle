/**
 * Calcule les destinataires des alertes ouvertes qui n'en ont pas encore
 * (alertes créées avant le routage, ou par le seed).
 *   pnpm alerts:route
 */
import { pathToFileURL } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { routeAlert } from "../src/core/team/alert-routing.ts";

export async function routeOpenAlerts(db: SupabaseClient) {
  const { data: alerts } = await db.from("alerts").select("id, organization_id, entity_type, entity_id, investigation_id, created_at").eq("status", "open");
  const { data: done } = await db.from("alert_recipients").select("alert_id");
  const routed = new Set((done ?? []).map((r) => r.alert_id));
  let n = 0;
  for (const a of alerts ?? []) {
    if (routed.has(a.id)) continue;
    const { data: steps } = await db.from("investigation_steps").select("detail").eq("investigation_id", a.investigation_id).gt("weight", 0);
    const codes = (steps ?? []).map((s) => (s.detail as { rule?: string })?.rule).filter((c): c is string => !!c);
    const concerned: string[] = [];
    if (a.entity_type === "email" && a.entity_id) {
      const { data: e } = await db.from("emails").select("assigned_to").eq("id", a.entity_id).maybeSingle();
      if (e?.assigned_to) concerned.push(e.assigned_to);
    } else if (a.entity_type === "payment" && a.entity_id) {
      const { data: p } = await db.from("payments").select("requested_by").eq("id", a.entity_id).maybeSingle();
      if (p?.requested_by) concerned.push(p.requested_by);
    }
    await routeAlert(db, a.organization_id, a.id, codes, concerned);
    n++;
  }
  return n;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  routeOpenAlerts(db).then((n) => console.log(`✅ ${n} alerte(s) routée(s).`));
}
