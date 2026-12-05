import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MapPin, Plane, Plus, Umbrella } from "lucide-react";
import { getSession } from "@/core/auth/session";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/components/ui";

export const metadata: Metadata = { title: "Agenda" };

const START_HOUR = 8;
const END_HOUR = 19;
const HOUR_PX = 56;
const DAYS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

/** Couleur stable par membre de l'équipe. */
const PALETTE = [
  "bg-brand-100 text-brand-900 border-brand-500",
  "bg-emerald-100 text-emerald-900 border-emerald-500",
  "bg-violet-100 text-violet-900 border-violet-500",
  "bg-amber-100 text-amber-900 border-amber-500",
  "bg-pink-100 text-pink-900 border-pink-500",
  "bg-teal-100 text-teal-900 border-teal-500",
  "bg-orange-100 text-orange-900 border-orange-500",
  "bg-sky-100 text-sky-900 border-sky-500",
];
const DOT = ["bg-brand-500", "bg-emerald-500", "bg-violet-500", "bg-amber-500", "bg-pink-500", "bg-teal-500", "bg-orange-500", "bg-sky-500"];

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const week = Number((await searchParams).w ?? 0) || 0;
  const session = await getSession();
  const supabase = await createClient();

  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + week * 7);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 7);

  const [{ data: members }, { data: events }] = await Promise.all([
    supabase.from("organization_members").select("id, full_name, job_title").eq("organization_id", session.organization.id).eq("is_active", true).order("created_at"),
    supabase
      .from("calendar_events")
      .select("*")
      .eq("organization_id", session.organization.id)
      .lt("starts_at", sunday.toISOString())
      .gt("ends_at", monday.toISOString())
      .order("starts_at"),
  ]);
  const team = members ?? [];
  const colorOf = (memberId: string | null) => Math.max(0, team.findIndex((m) => m.id === memberId)) % PALETTE.length;
  const nameOf = (memberId: string | null) => team.find((m) => m.id === memberId)?.full_name ?? "";

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const evs = events ?? [];
  const isLong = (e: (typeof evs)[number]) =>
    e.kind !== "meeting" || new Date(e.ends_at).getTime() - new Date(e.starts_at).getTime() >= 10 * 3_600_000;
  const longEvents = evs.filter(isLong);
  const timed = evs.filter((e) => !isLong(e));
  const absentToday = evs.filter((e) => (e.kind === "absence" || e.kind === "travel") && new Date(e.starts_at) <= now && new Date(e.ends_at) >= now);

  const monthLabel = monday.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const nowTop = ((now.getHours() + now.getMinutes() / 60 - START_HOUR) * HOUR_PX);

  return (
    <div className="flex h-full">
      {/* Panneau gauche */}
      <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r border-slate-100 p-5 xl:flex">
        <button className="inline-flex w-fit items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-float hover:bg-surface-2">
          <Plus className="h-5 w-5 text-brand-600" /> Créer
        </button>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Absents aujourd&apos;hui</p>
          {absentToday.length ? (
            <ul className="space-y-2">
              {absentToday.map((e) => (
                <li key={e.id} className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {e.kind === "travel" ? <Plane className="h-4 w-4" /> : <Umbrella className="h-4 w-4" />}
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{nameOf(e.member_id)}</p>
                    <p className="truncate">{e.title}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Toute l&apos;équipe est présente.</p>
          )}
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Équipe</p>
          <ul className="space-y-1.5">
            {team.map((m, i) => (
              <li key={m.id} className="flex items-center gap-2.5 text-sm text-slate-700">
                <span className={cn("h-3 w-3 rounded-sm", DOT[i % DOT.length])} />
                <span className="truncate">{m.full_name}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Semaine */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 px-5 py-4">
          <Link href="/demo/agenda" className="rounded-full px-4 py-2 text-sm font-medium ring-1 ring-slate-300 hover:bg-surface-2">Aujourd&apos;hui</Link>
          <Link href={`/demo/agenda?w=${week - 1}`} className="rounded-full p-2 hover:bg-surface-2"><ChevronLeft className="h-5 w-5" /></Link>
          <Link href={`/demo/agenda?w=${week + 1}`} className="rounded-full p-2 hover:bg-surface-2"><ChevronRight className="h-5 w-5" /></Link>
          <h1 className="text-[22px] font-normal capitalize">{monthLabel}</h1>
        </header>

        <div className="min-h-0 flex-1 overflow-auto">
          <div className="min-w-[760px]">
            {/* En-têtes de jours */}
            <div className="sticky top-0 z-20 grid grid-cols-[56px_repeat(7,1fr)] border-b border-slate-200 bg-white">
              <div />
              {days.map((d, i) => {
                const today = sameDay(d, now);
                return (
                  <div key={i} className="py-2 text-center">
                    <p className={cn("text-[11px] font-medium uppercase", today ? "text-brand-600" : "text-slate-500")}>{DAYS[i]}</p>
                    <p className={cn("mx-auto mt-0.5 flex h-10 w-10 items-center justify-center rounded-full text-[22px]", today ? "bg-brand-600 text-white" : "text-slate-700")}>
                      {d.getDate()}
                    </p>
                  </div>
                );
              })}
              {/* Événements longs (absences, déplacements) */}
              <div className="col-span-8 grid grid-cols-[56px_repeat(7,1fr)] gap-y-1 pb-2">
                {longEvents.map((e) => {
                  const s = Math.max(0, Math.floor((new Date(e.starts_at).getTime() - monday.getTime()) / 86_400_000));
                  const en = Math.min(6, Math.floor((new Date(e.ends_at).getTime() - 1 - monday.getTime()) / 86_400_000));
                  return (
                    <div
                      key={e.id}
                      className={cn("mx-0.5 flex items-center gap-1.5 truncate rounded-md border-l-4 px-2 py-0.5 text-xs font-medium", PALETTE[colorOf(e.member_id)])}
                      style={{ gridColumn: `${s + 2} / ${en + 3}` }}
                    >
                      {e.kind === "travel" ? <Plane className="h-3 w-3 shrink-0" /> : <Umbrella className="h-3 w-3 shrink-0" />}
                      <span className="truncate">{nameOf(e.member_id)} — {e.title}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grille horaire */}
            <div className="relative grid grid-cols-[56px_repeat(7,1fr)]">
              <div>
                {Array.from({ length: END_HOUR - START_HOUR }, (_, h) => (
                  <div key={h} className="relative pr-2 text-right text-[10px] text-slate-500" style={{ height: HOUR_PX }}>
                    <span className="relative -top-2">{h === 0 ? "" : `${START_HOUR + h}:00`}</span>
                  </div>
                ))}
              </div>
              {days.map((d, i) => (
                <div key={i} className={cn("relative border-l border-slate-100", i >= 5 && "bg-slate-50/60")}>
                  {Array.from({ length: END_HOUR - START_HOUR }, (_, h) => (
                    <div key={h} className="border-b border-slate-100" style={{ height: HOUR_PX }} />
                  ))}
                  {layoutDay(timed.filter((e) => sameDay(new Date(e.starts_at), d)))
                    .map(({ e, col, cols }) => {
                      const s = new Date(e.starts_at);
                      const en = new Date(e.ends_at);
                      const top = (s.getHours() + s.getMinutes() / 60 - START_HOUR) * HOUR_PX;
                      const height = Math.max(22, ((en.getTime() - s.getTime()) / 3_600_000) * HOUR_PX - 2);
                      return (
                        <div
                          key={e.id}
                          className={cn("absolute overflow-hidden rounded-md border-l-4 px-2 py-1 text-[11px] leading-tight ring-1 ring-white", PALETTE[colorOf(e.member_id)])}
                          style={{ top, height, left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)` }}
                          title={`${e.title} — ${nameOf(e.member_id)}`}
                        >
                          <p className="truncate font-semibold">{e.title}</p>
                          <p className="truncate opacity-80">
                            {s.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · {nameOf(e.member_id).split(" ")[0]}
                          </p>
                          {e.location && height > 50 && (
                            <p className="mt-0.5 flex items-center gap-1 truncate opacity-70"><MapPin className="h-3 w-3" />{e.location}</p>
                          )}
                        </div>
                      );
                    })}
                  {sameDay(d, now) && nowTop > 0 && nowTop < (END_HOUR - START_HOUR) * HOUR_PX && (
                    <div className="absolute inset-x-0 z-10 flex items-center" style={{ top: nowTop }}>
                      <span className="-ml-1.5 h-3 w-3 rounded-full bg-red-500" />
                      <span className="h-0.5 flex-1 bg-red-500" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Place les événements qui se chevauchent côte à côte (colonnes). */
function layoutDay<T extends { starts_at: string; ends_at: string }>(events: T[]) {
  const sorted = [...events].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const placed: { e: T; col: number; cols: number }[] = [];
  let cluster: { e: T; col: number; cols: number }[] = [];
  let clusterEnd = 0;
  const colEnds: number[] = [];
  const flush = () => {
    const n = Math.max(1, ...cluster.map((c) => c.col + 1));
    cluster.forEach((c) => (c.cols = n));
    placed.push(...cluster);
    cluster = [];
    colEnds.length = 0;
  };
  for (const e of sorted) {
    const s = new Date(e.starts_at).getTime();
    const en = new Date(e.ends_at).getTime();
    if (cluster.length && s >= clusterEnd) flush();
    let col = colEnds.findIndex((end) => end <= s);
    if (col === -1) col = colEnds.length;
    colEnds[col] = en;
    cluster.push({ e, col, cols: 1 });
    clusterEnd = Math.max(clusterEnd, en);
  }
  if (cluster.length) flush();
  return placed;
}
