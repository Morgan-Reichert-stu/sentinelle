"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { lookupCompanyRecord } from "@/core/directory/directory";
import { createClient } from "@/lib/supabase/server";
import { SIREN_PATTERN } from "@/lib/siren";

/** Ajoute une entreprise de l'annuaire à mes partenaires (fiche tiers pré-remplie depuis Sirene). */
export async function addFromDirectory(form: FormData) {
  const session = await requirePermission("contacts.write");
  const siren = z.string().regex(SIREN_PATTERN).parse(form.get("siren"));
  const kind = z.enum(["supplier", "customer"]).parse(form.get("kind"));
  const supabase = await createClient();
  const { data: existing } = await supabase.from("counterparties").select("id").eq("organization_id", session.organization.id).eq("siren", siren).maybeSingle();
  if (existing) redirect(`/partenaires?id=${existing.id}`);
  const c = await lookupCompanyRecord(siren);
  if (!c) redirect("/annuaire");
  const { data } = await supabase
    .from("counterparties")
    .insert({ organization_id: session.organization.id, kind, name: c.name, legal_name: c.name, siren, address: c.address || null })
    .select("id")
    .single();
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "counterparty.added_from_directory", entityType: "counterparty", entityId: data?.id, metadata: { siren, source: c.source } });
  redirect(data ? `/partenaires?id=${data.id}` : "/partenaires");
}
