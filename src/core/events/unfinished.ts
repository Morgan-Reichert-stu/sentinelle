import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * ANALYSES NON ABOUTIES — à afficher dans « À traiter » (src/core/inbox.ts).
 * Une situation (mail, virement, IBAN, facture) dont l'analyse a échoué ne doit jamais
 * passer en silence : la personne doit la vérifier elle-même.
 *
 * Sont retenus, sur les 30 derniers jours :
 *  - les événements « failed » (erreur pendant l'analyse, ou abandon après relances : recovery.ts) ;
 *  - les événements encore « pending » / « processing » depuis plus de 15 min
 *    (coupure de l'hébergeur ; la reprise automatique peut attendre la tâche planifiée quotidienne).
 * Sont écartés : une situation qui a déjà une alerte, ou dont un événement plus récent a été analysé.
 *
 * Lecture avec le client de la personne connectée (RLS « events: lecture » : membres de l'entreprise).
 */
const WINDOW_DAYS = 30;
const STUCK_AFTER_MS = 15 * 60_000;

export type UnfinishedAnalysis = {
  eventId: string;
  eventType: string;
  entityType: string | null;
  entityId: string | null;
  status: "failed" | "pending" | "processing";
  createdAt: string;
  title: string;
  subtitle: string;
};

const WHAT: Record<string, string> = {
  "mail.received": "un mail reçu",
  "payment.created": "un virement",
  "bank_account.added": "un nouvel IBAN",
  "invoice.received": "une facture reçue",
};

export async function getUnfinishedAnalyses(db: SupabaseClient<Database>, organizationId: string): Promise<UnfinishedAnalysis[]> {
  const now = Date.now();
  const since = new Date(now - WINDOW_DAYS * 86_400_000).toISOString();
  const stuckBefore = new Date(now - STUCK_AFTER_MS).toISOString();

  const { data: events } = await db
    .from("events")
    .select("id, type, entity_type, entity_id, status, created_at")
    .eq("organization_id", organizationId)
    .gte("created_at", since)
    .or(`status.eq.failed,and(status.in.(pending,processing),created_at.lt.${stuckBefore})`)
    .order("created_at", { ascending: false })
    .limit(20);
  if (!events?.length) return [];

  const entityIds = [...new Set(events.map((e) => e.entity_id).filter((id): id is string => !!id))];
  const [alerted, analysedLater] = entityIds.length
    ? await Promise.all([
        db.from("alerts").select("entity_id").eq("organization_id", organizationId).in("entity_id", entityIds).limit(100),
        db.from("events").select("entity_id, created_at").eq("organization_id", organizationId).eq("status", "done").in("entity_id", entityIds).limit(100),
      ])
    : [{ data: [] }, { data: [] }];

  // Rapprochement par identifiant seul (uuid unique) : le type d'entité de l'alerte peut différer de celui de l'événement
  const hasAlert = new Set((alerted.data ?? []).map((a) => a.entity_id));
  const lastDone = new Map<string, string>();
  for (const d of analysedLater.data ?? []) {
    const k = d.entity_id ?? "";
    if (!lastDone.has(k) || lastDone.get(k)! < d.created_at) lastDone.set(k, d.created_at);
  }

  const seen = new Set<string>();
  const out: UnfinishedAnalysis[] = [];
  for (const e of events) {
    const k = e.entity_id ?? "";
    if (e.entity_id) {
      if (seen.has(k) || hasAlert.has(k)) continue; // une seule tâche par situation ; l'alerte suffit
      if ((lastDone.get(k) ?? "") > e.created_at) continue; // analysée avec succès ensuite
      seen.add(k);
    }
    const what = WHAT[e.type] ?? "une situation";
    out.push({
      eventId: e.id,
      eventType: e.type,
      entityType: e.entity_type,
      entityId: e.entity_id,
      status: e.status as UnfinishedAnalysis["status"],
      createdAt: e.created_at,
      title: `Analyse non aboutie : vérifiez ${what} manuellement`,
      subtitle:
        e.status === "failed"
          ? "Sentinelle n'a pas pu terminer l'analyse. Avant de payer, vérifiez par un appel au numéro habituel."
          : "L'analyse est en attente. Elle sera relancée automatiquement ; en attendant, vérifiez avant de payer.",
    });
  }
  return out;
}

/**
 * « J'ai vérifié » : retire la tâche. L'événement passe en « skipped » (jamais relancé).
 * Serveur seulement, filtré par entreprise (le client service_role ignore la RLS).
 * L'appelant vérifie la session et la permission avant d'appeler.
 */
export async function dismissUnfinishedAnalysis(organizationId: string, eventId: string): Promise<boolean> {
  const { data } = await createAdminClient()
    .from("events")
    .update({ status: "skipped", processed_at: new Date().toISOString() })
    .eq("id", eventId)
    .eq("organization_id", organizationId)
    .in("status", ["failed", "pending", "processing"])
    .select("id");
  return !!data?.length;
}
