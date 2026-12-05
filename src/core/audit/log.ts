import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

export type AuditEntry = {
  organizationId: string;
  action: string; // ex. 'payment.approved', 'alert.marked_fraud'
  actorUserId?: string | null;
  actorKind?: "user" | "system" | "ai";
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
};

/** Journal d'audit immuable. Ne jamais y mettre de secret ni de donnée bancaire complète. */
export async function audit(entry: AuditEntry) {
  const { error } = await createAdminClient()
    .from("audit_logs")
    .insert({
      organization_id: entry.organizationId,
      action: entry.action,
      actor_user_id: entry.actorUserId ?? null,
      actor_kind: entry.actorKind ?? "user",
      entity_type: entry.entityType ?? null,
      entity_id: entry.entityId ?? null,
      metadata: (entry.metadata ?? {}) as NonNullable<Json>,
    });
  if (error) console.error("[audit] échec d'écriture", error.message);
}
