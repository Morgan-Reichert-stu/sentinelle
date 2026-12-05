import "server-only";
import { createClient } from "@/lib/supabase/server";
import { moduleForSignals, type TrainingModule } from "./modules";

/** « Cas de la semaine » : la dernière vraie alerte de l'entreprise, transformée en leçon. */
export async function caseOfTheWeek(organizationId: string): Promise<null | {
  module: TrainingModule;
  alertId: string;
  title: string;
  email: { from: string; subject: string; excerpt: string } | null;
  clues: string[];
}> {
  const supabase = await createClient();
  const { data: alert } = await supabase
    .from("alerts")
    .select("id, title, entity_type, entity_id, investigations(investigation_steps(label, outcome))")
    .eq("organization_id", organizationId)
    .in("level", ["high", "critical"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!alert) return null;
  const steps = (alert.investigations?.investigation_steps ?? []) as { label: string; outcome: string }[];
  const clues = steps.filter((s) => s.outcome === "fail" || s.outcome === "warn").map((s) => s.label).slice(0, 5);
  let email = null;
  if (alert.entity_type === "email" && alert.entity_id) {
    const { data: e } = await supabase.from("emails").select("from_name, from_address, subject, body_text").eq("id", alert.entity_id).maybeSingle();
    if (e) email = { from: `${e.from_name ?? ""} <${e.from_address}>`, subject: e.subject, excerpt: e.body_text.slice(0, 420) };
  }
  return { module: moduleForSignals(clues.concat(alert.title)), alertId: alert.id, title: alert.title, email, clues };
}
