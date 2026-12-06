"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { buildScenarioMail, SCENARIOS } from "@/core/demo/scenarios";
import { publishEvent } from "@/core/events/bus";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

/**
 * DÉMO — « Simuler une attaque » : fait arriver un mail réaliste dans la boîte,
 * construit à partir des VRAIS tiers et membres de l'entreprise, puis le publie
 * sur le bus d'événements. L'IA l'analyse alors exactement comme un vrai mail.
 */
export type { Scenario } from "@/core/demo/scenarios";

export async function simulateEmail(formData: FormData) {
  const session = await requirePermission("mail.read");
  const scenario = z.enum(SCENARIOS).parse(formData.get("scenario"));
  const supabase = await createClient();
  const org = session.organization;

  const [{ data: suppliers }, { data: members }] = await Promise.all([
    supabase.from("counterparties").select("id, name, email_domains, contacts(full_name, email)").eq("organization_id", org.id).eq("kind", "supplier"),
    supabase.from("organization_members").select("full_name, role, job_title").eq("organization_id", org.id),
  ]);
  // Priorité aux fournisseurs membres du Réseau Sentinelle (pour montrer la double vérification)
  const { data: rels } = await supabase.from("org_relationships").select("customer_counterparty_id").eq("customer_org_id", org.id).eq("status", "active");
  const networked = new Set((rels ?? []).map((r) => r.customer_counterparty_id));
  const usable = (suppliers ?? []).filter((s) => s.email_domains.length && s.contacts.length);
  const pool = usable.filter((s) => networked.has(s.id)).length ? usable.filter((s) => networked.has(s.id)) : usable;
  const supplier = pool[Math.floor(Math.random() * pool.length)] ?? suppliers?.[0];
  const boss = (members ?? []).find((m) => m.role === "owner");
  const to = [session.member.email];
  const firstName = session.member.fullName.split(" ")[0];

  const mail = buildScenarioMail({ scenario, supplier: supplier ?? null, boss: boss ?? null, recipientFirstName: firstName, orgEmailDomains: org.emailDomains });

  const { data: email, error } = await supabase
    .from("emails")
    .insert({ organization_id: org.id, to_addresses: to, is_read: false, ...mail, headers: mail.headers as NonNullable<Json> })
    .select("id")
    .single();
  if (error || !email) throw new Error(`Simulation impossible : ${error?.message}`);

  await publishEvent({
    type: "mail.received",
    organizationId: org.id,
    sourceModule: "mail",
    entityType: "email",
    entityId: email.id,
    payload: { emailId: email.id },
  });

  redirect(`/demo/mail?id=${email.id}`);
}
