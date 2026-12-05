"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { CONNECTORS } from "@/core/integrations/registry";
import { ingest } from "@/core/integrations/ingest";
import { pivotRecord } from "@/core/integrations/pivot";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * DÉMO — une facture électronique arrive de la plateforme agréée.
 * Elle passe par le VRAI chemin : connecteur `demo-pa` → modèle pivot → ingestion → analyse.
 *   legit : facture habituelle, IBAN certifié par le fournisseur
 *   fraud : même fournisseur, mais un IBAN étranger jamais certifié (compte fournisseur piraté)
 */
const SCENARIOS = ["legit", "fraud"] as const;

function ltIban() {
  const bban = "73300" + String(Math.floor(Math.random() * 1e11)).padStart(11, "0");
  let r = 0;
  for (const ch of bban + "LT00") {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) r = (r * 10 + Number(d)) % 97;
  }
  return `LT${String(98 - r).padStart(2, "0")}${bban}`;
}

export async function simulateInvoice(formData: FormData) {
  const session = await requirePermission("finance.read");
  const scenario = z.enum(SCENARIOS).parse(formData.get("scenario"));
  const supabase = await createClient();
  const org = session.organization.id;

  // Fournisseur membre du réseau en priorité (sa page certifiée sert de référence)
  const { data: rels } = await supabase.from("org_relationships").select("customer_counterparty_id, supplier_org_id").eq("customer_org_id", org).eq("status", "active");
  const { data: levels } = rels?.length
    ? await createAdminClient().from("organizations").select("id, certification_level").in("id", rels.map((r) => r.supplier_org_id))
    : { data: [] as { id: string; certification_level: number }[] };
  const levelOf = (cpId: string) => {
    const rel = (rels ?? []).find((r) => r.customer_counterparty_id === cpId);
    return rel ? ((levels ?? []).find((l) => l.id === rel.supplier_org_id)?.certification_level ?? 0) : -1;
  };
  const { data: suppliers } = await supabase.from("counterparties").select("id, name, siren, vat_number, country").eq("organization_id", org).eq("kind", "supplier").not("siren", "is", null);
  // Le fournisseur le plus certifié (son IBAN prouvé par sa banque sert de référence)
  const supplier = [...(suppliers ?? [])].sort((a, b) => levelOf(b.id) - levelOf(a.id))[0];
  if (!supplier) redirect("/demo/factures");
  const { data: account } = await supabase.from("bank_accounts").select("iban").eq("counterparty_id", supplier.id).eq("verification", "callback_ok").order("created_at").limit(1).maybeSingle();

  const legit = scenario === "legit";
  const net = legit ? 1033.33 : 15333.33;
  const now = new Date();
  const due = new Date(now.getTime() + 30 * 86_400_000);
  const raw = {
    event: "invoice.received" as const,
    platform: "Plateforme agréée (démo)",
    format: "factur-x" as const,
    invoice: {
      id: `pa-${crypto.randomUUID()}`,
      number: `F-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`,
      issue_date: now.toISOString().slice(0, 10),
      due_date: due.toISOString().slice(0, 10),
      currency: "EUR",
      totals: { net, vat: Math.round(net * 0.2 * 100) / 100, gross: Math.round(net * 1.2 * 100) / 100 },
    },
    seller: { name: supplier.name, siren: supplier.siren ?? undefined, vat_id: supplier.vat_number ?? undefined, country: supplier.country },
    payment: { iban: legit && account ? account.iban : ltIban() },
  };

  const connector = CONNECTORS["demo-pa"];
  const pivot = pivotRecord.parse(connector.toPivot(raw as never));
  const result = await ingest(org, connector.id, pivot);
  redirect(`/demo/factures?id=${result.entity?.id ?? ""}`);
}
