"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { createClient } from "@/lib/supabase/server";

/** Alerte réseau (« alerte de quartier ») : marquer comme lue. RLS : membres de l'entreprise destinataire. */
export async function dismissBroadcast(form: FormData) {
  const session = await requirePermission("network.request");
  const id = z.uuid().parse(form.get("id"));
  const supabase = await createClient();
  await supabase
    .from("network_broadcasts")
    .update({ status: "dismissed", dismissed_by: session.userId, dismissed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("organization_id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "network.collective_alert_read", entityType: "network_broadcast", entityId: id });
  revalidatePath("/", "layout");
  redirect("/a-traiter");
}
