"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { disconnectGmail, syncGmail } from "@/core/integrations/gmail-sync";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Connecteurs « démo » : le parcours d'ajout est simulé (aucune connexion réelle à l'outil),
 * mais le connecteur est bien enregistré (table `integrations`) et tracé dans le journal.
 * Production : OAuth de l'éditeur, jetons dans un coffre, synchronisation planifiée.
 */
const schema = z.object({ provider: z.string().regex(/^[a-z0-9-]{2,60}$/), label: z.string().min(1).max(120), stats: z.record(z.string(), z.number().int().min(0)).optional() });

export async function connectDemo(input: { provider: string; label: string; stats?: Record<string, number> }) {
  const session = await requirePermission("settings.manage");
  const { provider, label, stats } = schema.parse(input);
  const db = createAdminClient();
  const { error } = await db.from("integrations").upsert(
    { organization_id: session.organization.id, provider: `demo-${provider}`, status: "active", settings: { label, simulated: true, stats: stats ?? {} }, last_sync_at: new Date().toISOString(), last_error: null },
    { onConflict: "organization_id,provider" },
  );
  if (error) return { error: "Impossible d'enregistrer le connecteur." };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "integration.connected", entityType: "integration", metadata: { provider, simulated: true } });
  revalidatePath("/connectors");
  return { ok: true };
}

export async function disconnectDemo(form: FormData) {
  const session = await requirePermission("settings.manage");
  const provider = z.string().regex(/^[a-z0-9-]{2,60}$/).parse(form.get("provider"));
  await createAdminClient().from("integrations").delete().eq("organization_id", session.organization.id).eq("provider", `demo-${provider}`);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "integration.disconnected", entityType: "integration", metadata: { provider } });
  revalidatePath("/connectors");
}

/** Gmail réel : relever la boîte maintenant. */
export async function syncGmailNow() {
  const session = await requirePermission("settings.manage");
  await syncGmail(session.organization.id);
  revalidatePath("/connectors");
}

/** Gmail réel : retirer l'accès (révoqué chez Google, jeton supprimé). */
export async function disconnectGmailAction() {
  const session = await requirePermission("settings.manage");
  await disconnectGmail(session.organization.id, session.userId);
  revalidatePath("/connectors");
}
