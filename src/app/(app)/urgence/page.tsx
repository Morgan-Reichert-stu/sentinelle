import type { Metadata } from "next";
import { z } from "zod";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { EmergencyFlow, type EmergencyPrefill } from "./emergency-flow";

export const metadata: Metadata = { title: "Procédure d'urgence" };

/**
 * « J'AI PAYÉ UN FRAUDEUR » — procédure d'urgence quand l'argent est déjà parti.
 * Optionnel : ?alert=<id> pré-remplit le dossier depuis l'alerte (lecture seule,
 * limitée à l'entreprise connectée).
 */
export default async function EmergencyPage({ searchParams }: { searchParams: Promise<{ alert?: string }> }) {
  const { alert: alertParam } = await searchParams;
  const session = await getSession();
  const alertId = z.uuid().safeParse(alertParam).success ? alertParam! : null;
  const prefill = alertId ? await loadPrefill(session.organization.id, alertId) : null;

  return <EmergencyFlow companyName={session.organization.name} prefill={prefill} storageKey={`sentinelle_urgence_${prefill?.alertId ?? "libre"}`} />;
}

async function loadPrefill(organizationId: string, alertId: string): Promise<EmergencyPrefill | null> {
  const supabase = await createClient();
  const { data: alert } = await supabase
    .from("alerts")
    .select("id, title, category, amount_at_stake, entity_type, entity_id, created_at, investigation_id")
    .eq("id", alertId)
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (!alert) return null;

  const prefill: EmergencyPrefill = {
    alertId: alert.id,
    alertTitle: alert.title,
    category: alert.category,
    amount: alert.amount_at_stake != null ? String(alert.amount_at_stake) : "",
    iban: "",
    paidAt: alert.created_at,
    source: "",
    summary: null,
  };

  if (alert.investigation_id) {
    const { data: inv } = await supabase.from("investigations").select("summary").eq("id", alert.investigation_id).eq("organization_id", organizationId).maybeSingle();
    prefill.summary = inv?.summary ?? null;
  }

  if (alert.entity_id && alert.entity_type === "payment") {
    const { data: p } = await supabase.from("payments").select("iban, amount, created_at").eq("id", alert.entity_id).eq("organization_id", organizationId).maybeSingle();
    if (p) {
      prefill.iban = p.iban ?? "";
      prefill.amount = p.amount != null ? String(p.amount) : prefill.amount;
      prefill.paidAt = p.created_at;
    }
  } else if (alert.entity_id && alert.entity_type === "email") {
    const { data: e } = await supabase.from("emails").select("from_address, subject, received_at").eq("id", alert.entity_id).eq("organization_id", organizationId).maybeSingle();
    if (e) {
      prefill.source = e.subject ? `${e.from_address} (objet : « ${e.subject} »)` : e.from_address;
      prefill.paidAt = e.received_at ?? prefill.paidAt;
    }
  } else if (alert.entity_id && alert.entity_type === "invoice") {
    const { data: f } = await supabase.from("invoices").select("payment_iban, total_ttc, platform").eq("id", alert.entity_id).eq("organization_id", organizationId).maybeSingle();
    if (f) {
      prefill.iban = f.payment_iban ?? "";
      prefill.amount = f.total_ttc != null ? String(f.total_ttc) : prefill.amount;
      prefill.source = f.platform ? `Facture électronique reçue via ${f.platform}` : "Facture électronique";
    }
  }
  return prefill;
}
