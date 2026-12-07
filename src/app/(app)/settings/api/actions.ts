"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { consumeApproval } from "@/core/auth/approvals";
import { requirePermission } from "@/core/auth/session";
import { audit } from "@/core/audit/log";
import { generateApiKey } from "@/core/integrations/api-keys";
import { createAdminClient } from "@/lib/supabase/admin";

export type KeyState = { error?: string; ok?: string; key?: string } | undefined;

/** Crée une clé d'API. La clé complète n'est renvoyée qu'UNE fois. */
export async function createApiKey(_: KeyState, form: FormData): Promise<KeyState> {
  const session = await requirePermission("settings.manage");
  const name = z.string().trim().min(1).max(80).safeParse(form.get("name"));
  if (!name.success) return { error: "Donnez un nom à la clé (ex. « CRM commercial »)." };
  const refused = await consumeApproval(session, "api_key.create", form.get("approval_id"), name.data);
  if (refused) return { error: refused };
  const { key, prefix, hash } = generateApiKey();
  // Écriture serveur uniquement (RLS, migration 0027) : permission, double authentification et validation téléphone vérifiées ci-dessus.
  const { data, error } = await createAdminClient()
    .from("api_keys")
    .insert({ organization_id: session.organization.id, name: name.data, prefix, key_hash: hash, created_by: session.member.id })
    .select("id")
    .single();
  if (error || !data) return { error: "Création impossible pour le moment. Réessayez." };
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "api_key.created", entityType: "api_key", entityId: data.id, metadata: { name: name.data, prefix } });
  revalidatePath("/settings/api");
  return { ok: "Clé créée. Copiez-la maintenant : elle ne sera plus affichée.", key };
}

export async function revokeApiKey(form: FormData) {
  const session = await requirePermission("settings.manage");
  const id = z.uuid().parse(form.get("id"));
  await createAdminClient().from("api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("organization_id", session.organization.id);
  await audit({ organizationId: session.organization.id, actorUserId: session.userId, action: "api_key.revoked", entityType: "api_key", entityId: id });
  revalidatePath("/settings/api");
}
