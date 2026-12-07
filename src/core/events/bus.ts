import "server-only";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import type { DomainEvent, EventType } from "./catalog";

/**
 * Publie un événement métier :
 *  1. il est persisté dans `public.events` (traçabilité, rejouable) ;
 *  2. l'orchestrateur IA le traite APRÈS la réponse HTTP (aucune latence
 *     pour l'utilisateur : zéro friction) ;
 *  3. les événements de la même entreprise restés bloqués sont relancés (recovery.ts).
 *
 * Usage dans un module (Server Action) :
 *   await publishEvent({ type: "payment.created", organizationId, sourceModule: "finance",
 *                        entityType: "payment", entityId: id, payload: { paymentId: id } });
 */
export async function publishEvent<T extends EventType>(event: DomainEvent<T>): Promise<string> {
  const { data, error } = await createAdminClient()
    .from("events")
    .insert({
      organization_id: event.organizationId,
      type: event.type,
      source_module: event.sourceModule,
      entity_type: event.entityType ?? null,
      entity_id: event.entityId ?? null,
      actor_member_id: event.actorMemberId ?? null,
      payload: event.payload as unknown as NonNullable<Json>,
    })
    .select("id")
    .single();

  if (error || !data) throw new Error(`Publication de l'événement impossible : ${error?.message}`);

  const eventId = data.id;
  after(async () => {
    // Import dynamique : évite un cycle core <-> ai et garde le bus léger.
    try {
      // Réservation atomique : seul celui qui fait passer l'événement de « pending » à « processing » l'analyse
      // (une reprise concurrente — recovery.ts — ne peut plus le traiter une seconde fois : pas de double alerte)
      const { data: claimed } = await createAdminClient()
        .from("events")
        .update({ status: "processing" })
        .eq("id", eventId)
        .eq("status", "pending")
        .select("id");
      if (!claimed?.length) return;
      const { processEvent } = await import("@/ai/orchestrator/orchestrator");
      await processEvent(eventId);
    } catch (e) {
      // L'événement reste « pending »/« processing » : la reprise (ici ou par la tâche planifiée) le relancera
      console.error("[événements] traitement impossible", eventId, e);
    } finally {
      // Une seule relance d'un événement bloqué de la même entreprise : la fonction reste courte (voir recovery.ts)
      const { recoverStuckEvents } = await import("./recovery");
      await recoverStuckEvents({ organizationId: event.organizationId, limit: 1 }).catch((e) => console.error("[événements] reprise impossible", e));
    }
  });
  return eventId;
}
