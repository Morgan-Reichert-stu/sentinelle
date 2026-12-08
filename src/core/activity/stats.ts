import "server-only";
import { staffDb } from "@/core/staff/db";

/** Lecture des statistiques d'activité (console d'équipe). Aucune donnée personnelle : des comptes par jour. */
export type SeriesRow = { day: string; metric: string; n: number };

export async function loadSeries(days: number): Promise<SeriesRow[]> {
  const { data, error } = await staffDb().rpc("staff_activity_series", { p_days: days });
  if (error) return [];
  return ((data ?? []) as { day: string; metric: string; n: number | string }[]).map((r) => ({ day: r.day, metric: r.metric, n: Number(r.n) }));
}

export async function loadTop(days: number, limit = 25): Promise<{ area: string; route: string; hits: number }[]> {
  const { data, error } = await staffDb().rpc("staff_activity_top", { p_days: days, p_limit: limit });
  if (error) return [];
  return ((data ?? []) as { area: string; route: string; hits: number | string }[]).map((r) => ({ ...r, hits: Number(r.hits) }));
}

/** Les `days` derniers jours (heure de Paris), du plus ancien au plus récent, au format AAAA-MM-JJ. */
export function lastDays(days: number): string[] {
  const out: string[] = [];
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Paris" }));
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }
  return out;
}

/** Série quotidienne (jours sans activité = 0) pour les métriques retenues par le filtre. */
export function daySeries(rows: SeriesRow[], days: number, keep: (metric: string) => boolean): number[] {
  const by = new Map<string, number>();
  for (const r of rows) if (keep(r.metric)) by.set(r.day, (by.get(r.day) ?? 0) + r.n);
  return lastDays(days).map((d) => by.get(d) ?? 0);
}
