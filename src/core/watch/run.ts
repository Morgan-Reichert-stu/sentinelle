import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { classify } from "./classify";
import { fetchFeed, parseFeed } from "./feeds";

/**
 * VEILLE — une tournée du veilleur : lit chaque source officielle active, garde les publications
 * qui parlent d'une attaque connue (linked) ou d'une fraude sans type connu (candidate).
 * N'écrit que dans threat_watch_* : la bibliothèque d'attaques n'est jamais modifiée ici.
 * Rejouable : une publication déjà vue (même adresse) n'est pas réécrite.
 */
export async function runThreatWatch() {
  const db = createAdminClient();
  const { data: sources, error } = await db.from("threat_watch_sources").select("code, name, url").eq("is_enabled", true).order("code");
  if (error) throw new Error(`Sources de veille illisibles : ${error.message}`);

  const report: { source: string; read: number; kept: number; added: number; error: string | null }[] = [];
  for (const s of sources ?? []) {
    const line = { source: s.code, read: 0, kept: 0, added: 0, error: null as string | null };
    try {
      const items = parseFeed(await fetchFeed(s.url), s.url);
      line.read = items.length;
      const rows = items.flatMap((it) => {
        const c = classify(it.title, it.summary);
        return c ? [{ source_code: s.code, url: it.url, title: it.title, summary: it.summary, published_at: it.publishedAt, attack_type_id: c.attackTypeId, keywords: c.keywords, status: c.status }] : [];
      });
      line.kept = rows.length;
      if (rows.length) {
        const { data: added, error: writeError } = await db.from("threat_watch_items").upsert(rows, { onConflict: "url", ignoreDuplicates: true }).select("id");
        if (writeError) throw new Error(writeError.message);
        line.added = added?.length ?? 0;
      }
    } catch (e) {
      line.error = e instanceof Error ? e.message.slice(0, 200) : "Erreur inconnue";
    }
    await db
      .from("threat_watch_sources")
      .update({ last_run_at: new Date().toISOString(), last_status: line.error ? "error" : "ok", last_error: line.error, last_item_count: line.read })
      .eq("code", s.code);
    report.push(line);
  }
  return { ranAt: new Date().toISOString(), added: report.reduce((n, r) => n + r.added, 0), failed: report.filter((r) => r.error).length, sources: report };
}

/** Résumé public de la veille (page /agents) : uniquement des publications déjà publiques. */
export async function watchSummary() {
  const db = createAdminClient();
  const [{ data: sources }, { count: linked }, { count: candidates }, { data: latest }, { data: activity }] = await Promise.all([
    db.from("threat_watch_sources").select("code, name, last_run_at, last_status").eq("is_enabled", true),
    db.from("threat_watch_items").select("id", { count: "exact", head: true }).eq("status", "linked"),
    db.from("threat_watch_items").select("id", { count: "exact", head: true }).eq("status", "candidate"),
    db.from("threat_watch_items").select("id, title, url, status, published_at, source_code, attack_type_id").order("published_at", { ascending: false, nullsFirst: false }).limit(4),
    db.from("attack_type_activity").select("attack_type_id, name_fr, sightings_total").gt("sightings_total", 0).order("sightings_total", { ascending: false }).limit(40),
  ]);
  const names = new Map((activity ?? []).map((a) => [a.attack_type_id, a.name_fr]));
  const sourceNames = new Map((sources ?? []).map((s) => [s.code, s.name]));
  const runs = (sources ?? []).map((s) => s.last_run_at).filter((d): d is string => !!d).sort();
  return {
    sources: (sources ?? []).length,
    sourcesOk: (sources ?? []).filter((s) => s.last_status === "ok").length,
    lastRunAt: runs.at(-1) ?? null,
    linked: linked ?? 0,
    candidates: candidates ?? 0,
    attackTypesSeen: (activity ?? []).length,
    latest: (latest ?? []).map((i) => ({
      id: i.id,
      title: i.title,
      url: i.url,
      source: sourceNames.get(i.source_code) ?? i.source_code,
      attack: i.attack_type_id ? (names.get(i.attack_type_id) ?? i.attack_type_id) : null,
      publishedAt: i.published_at,
    })),
  };
}

export type WatchSummary = Awaited<ReturnType<typeof watchSummary>>;

/** Même résumé, gardé 20 s en mémoire : la page publique interroge le serveur plusieurs fois par seconde. */
let cached: { at: number; value: WatchSummary } | null = null;
export async function cachedWatchSummary() {
  if (cached && Date.now() - cached.at < 20_000) return cached.value;
  cached = { at: Date.now(), value: await watchSummary() };
  return cached.value;
}
