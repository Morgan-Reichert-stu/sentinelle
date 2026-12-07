import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

/**
 * REPRISE DES ÉVÉNEMENTS BLOQUÉS OU EN ÉCHEC.
 * Un événement est traité dans `after()` (src/core/events/bus.ts). Si la fonction est coupée
 * (délai maximal de l'hébergeur, plantage, redéploiement), il reste « pending » ou « processing ».
 * Si l'analyse lève une erreur (base ou LLM indisponible un instant), l'orchestrateur le passe « failed ».
 * Sans reprise, la situation (ex. un faux RIB) ne serait jamais analysée.
 *
 * Règle :
 *  - « pending » depuis plus de 2 min, « processing » depuis plus de 10 min, ou « failed » par l'orchestrateur
 *    depuis plus de 2 min et créé il y a moins de 24 h → relancé ;
 *  - au plus MAX_ATTEMPTS relances (compteur gardé dans `payload._recovery`, sans migration) ;
 *  - au-delà → « failed » définitif (plus jamais relancé).
 *
 * Avant une relance :
 *  - les enquêtes de l'événement restées « running » sont closes en « failed » (pas d'enquête orpheline) ;
 *  - si une enquête de l'événement a déjà produit une alerte, l'événement est clos « done » sans relance
 *    (la coupure a eu lieu après l'alerte, pendant le routage ou l'audit : pas de seconde alerte).
 *
 * Déclenchement :
 *  - à chaque nouvel événement de la même entreprise (bus.ts, une seule relance, après le nouveau) ;
 *  - par la tâche planifiée GET /api/cron/recover-events (toutes entreprises, CRON_SECRET) :
 *    une fois par jour à 4 h (vercel.json ; Vercel Hobby n'autorise pas plus). Une entreprise peu active
 *    peut donc attendre jusqu'à 24 h une relance.
 * Visibilité : tant qu'un événement est « failed », ou bloqué depuis plus de 15 min, getUnfinishedAnalyses()
 * (src/core/events/unfinished.ts) le liste comme « Analyse non aboutie » pour À traiter (src/core/inbox.ts doit
 * l'appeler : vérifier avec grep « getUnfinishedAnalyses » que c'est bien branché).
 */
const PENDING_AFTER_MS = 2 * 60_000;
const PROCESSING_AFTER_MS = 10 * 60_000;
/** Un échec de l'orchestrateur n'est relancé que s'il est récent (un événement ancien n'a plus d'intérêt) */
const FAILED_RETRY_WINDOW_MS = 24 * 3_600_000;
export const MAX_ATTEMPTS = 2;

type Recovery = { attempts: number; at: string };

function recoveryOf(payload: Json): Recovery {
  const r = payload && typeof payload === "object" && !Array.isArray(payload) ? (payload as Record<string, Json>)._recovery : null;
  if (r && typeof r === "object" && !Array.isArray(r) && typeof r.attempts === "number") return { attempts: r.attempts, at: String(r.at ?? "") };
  return { attempts: 0, at: "" };
}

export async function recoverStuckEvents(
  opts: { organizationId?: string; limit?: number; budgetMs?: number } = {},
): Promise<{ retried: number; failed: number; closed: number }> {
  const db = createAdminClient();
  const now = Date.now();
  // Budget de temps : on ne commence pas une relance qu'on n'aurait pas le temps de finir
  const deadline = opts.budgetMs ? now + opts.budgetMs : Infinity;
  const pendingBefore = new Date(now - PENDING_AFTER_MS).toISOString();

  let q = db
    .from("events")
    .select("id, status, payload, created_at")
    .lt("created_at", pendingBefore)
    // pending / processing : bloqués ; failed récent : échec de l'orchestrateur (les abandons sont filtrés plus bas)
    // (un abandon a déjà MAX_ATTEMPTS relances : exclu ici pour ne pas occuper la place d'un événement à relancer)
    .or(
      `status.in.(pending,processing),and(status.eq.failed,created_at.gt.${new Date(now - FAILED_RETRY_WINDOW_MS).toISOString()},or(payload->_recovery.is.null,payload->_recovery->>attempts.lt.${MAX_ATTEMPTS}))`,
    )
    .order("created_at", { ascending: true })
    .limit(opts.limit ?? 10);
  if (opts.organizationId) q = q.eq("organization_id", opts.organizationId);
  const { data: stuck, error } = await q;
  if (error || !stuck?.length) return { retried: 0, failed: 0, closed: 0 };

  let retried = 0;
  let failed = 0;
  let closed = 0;
  const { processEvent } = await import("@/ai/orchestrator/orchestrator");

  for (const ev of stuck) {
    if (Date.now() > deadline) break;
    const rec = recoveryOf(ev.payload);
    // Date de référence : dernière relance, sinon création de l'événement
    const since = Date.parse(rec.at || ev.created_at);
    if (ev.status === "processing" && now - since < PROCESSING_AFTER_MS) continue; // peut-être encore en cours
    if (ev.status === "pending" && now - since < PENDING_AFTER_MS) continue;
    if (ev.status === "failed" && now - since < PENDING_AFTER_MS) continue; // laisse passer une panne passagère

    if (rec.attempts >= MAX_ATTEMPTS) {
      if (ev.status === "failed") continue; // déjà abandonné : reste visible dans À traiter
      await db.from("events").update({ status: "failed", processed_at: new Date().toISOString() }).eq("id", ev.id).eq("status", ev.status);
      console.error("[événements] abandon après relances", ev.id);
      failed += 1;
      continue;
    }

    // Réservation : seule la requête qui fait passer l'état relance l'événement
    const base = ev.payload && typeof ev.payload === "object" && !Array.isArray(ev.payload) ? ev.payload : {};
    // (même état ET même dernière relance : deux reprises simultanées ne relancent pas deux fois)
    let claim = db
      .from("events")
      // directement « processing » : la relance est réservée, aucune autre exécution ne la reprend avant 10 min
      .update({ status: "processing", payload: { ...base, _recovery: { attempts: rec.attempts + 1, at: new Date().toISOString() } } })
      .eq("id", ev.id)
      .eq("status", ev.status);
    claim = rec.at ? claim.eq("payload->_recovery->>at", rec.at) : claim.is("payload->_recovery", null);
    const { data: claimed } = await claim.select("id");
    if (!claimed?.length) continue;

    // Enquêtes laissées « running » par la tentative coupée : closes, et une alerte déjà créée n'est pas recréée
    await db
      .from("investigations")
      .update({ status: "failed", summary: "Analyse interrompue, relancée automatiquement.", completed_at: new Date().toISOString() })
      .eq("event_id", ev.id)
      .eq("status", "running");
    const { count: alerted } = await db
      .from("alerts")
      .select("id, investigations!inner(event_id)", { count: "exact", head: true })
      .eq("investigations.event_id", ev.id);
    if (alerted) {
      await db.from("events").update({ status: "done", processed_at: new Date().toISOString() }).eq("id", ev.id);
      closed += 1;
      continue;
    }

    retried += 1;
    try {
      await processEvent(ev.id);
    } catch (e) {
      console.error("[événements] relance impossible", ev.id, e);
    }
  }
  return { retried, failed, closed };
}
