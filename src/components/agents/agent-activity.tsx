"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/components/ui";
import { AGENT_COLORS, AGENT_NAMES, type ActivityItem } from "@/core/pool/activity-model";
import { AgentGraph } from "./agent-graph";

type Feed = { items: ActivityItem[]; agents: { code: string; enabled: boolean; running: boolean; lastAt: string | null }[]; pending: number; now: string };

const DOT: Record<ActivityItem["tone"], string> = { ok: "bg-emerald-500", warn: "bg-amber-500", bad: "bg-red-500", info: "bg-slate-400" };

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 5) return "à l'instant";
  if (s < 60) return `il y a ${s} s`;
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

/** Fil en direct des agents de l'entreprise : relevé toutes les 2,5 s tant que la fenêtre est visible. */
export function AgentActivity({ compact }: { compact?: boolean }) {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [tab, setTab] = useState<"notif" | "work">("notif");
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const known = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch("/api/agent-activity", { cache: "no-store" });
          if (res.status === 401) {
            setError(true);
          } else if (res.ok && !stop) {
            const data = (await res.json()) as Feed;
            if (known.current) {
              const added = data.items.filter((i) => !known.current!.has(i.id)).map((i) => i.id);
              if (added.length) setFresh(new Set(added));
            }
            known.current = new Set(data.items.map((i) => i.id));
            setFeed(data);
            setError(false);
          }
        } catch {
          /* réseau coupé : on réessaie au prochain passage */
        }
        setNow(Date.now());
      }
      if (!stop) timer = setTimeout(tick, 2500);
    };
    void tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, []);

  const notif = useMemo(() => (feed?.items ?? []).filter((i) => i.kind === "notification" || i.kind === "proposal").slice(0, 30), [feed]);
  const work = useMemo(() => (feed?.items ?? []).filter((i) => i.kind === "finding" || i.kind === "execution").slice(0, 30), [feed]);
  const working = (feed?.agents ?? []).filter((a) => a.running).length;

  const status = (
    <span className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold", working > 0 ? "bg-emerald-50 text-emerald-800" : "bg-surface-2 text-muted-foreground")}>
      <span className="relative flex size-2">
        {working > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />}
        <span className={cn("relative inline-flex size-2 rounded-full", working > 0 ? "bg-emerald-500" : "bg-slate-400")} />
      </span>
      {working > 0 ? `${working} agent${working > 1 ? "s" : ""} au travail` : "En veille"}
    </span>
  );
  const proposals = feed && feed.pending > 0 && (
    <Link href="/a-traiter" className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200">
      {feed.pending} proposition{feed.pending > 1 ? "s" : ""} à décider
    </Link>
  );
  const problem = error ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Session expirée. Reconnectez-vous pour reprendre le direct.</p> : !feed ? <p className="text-sm text-muted-foreground">Chargement de l&apos;activité…</p> : null;

  // Panneau de l'assistant : le schéma, puis une liste au choix
  if (compact) {
    return (
      <div data-agent-activity className="flex h-full min-h-0 flex-col overflow-hidden px-4 pb-3 pt-3">
        <div className="mb-1 flex shrink-0 items-center gap-2">{status}<span className="ml-auto">{proposals}</span></div>
        {problem}
        {feed && (
          <>
            <AgentGraph agents={feed.agents} items={feed.items} pending={feed.pending} now={now} />
            <div className="my-1.5 flex shrink-0 gap-1" role="tablist" aria-label="Afficher">
              {([["notif", "Notifications", notif.length], ["work", "Travail en direct", work.length]] as const).map(([id, label, n]) => (
                <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("rounded-full px-2.5 py-1 text-xs font-medium transition", tab === id ? "bg-slate-900 text-white" : "text-muted-foreground hover:bg-surface-2")}>
                  {label} <span className="tabular-nums opacity-70">{n}</span>
                </button>
              ))}
            </div>
            <Feed id={tab === "notif" ? "notifications" : "work"} items={tab === "notif" ? notif : work} fresh={fresh} now={now} />
          </>
        )}
      </div>
    );
  }

  // Page de la console : en-tête, schéma, puis deux colonnes — le tout sans défilement
  return (
    <div data-agent-activity className="mx-auto flex h-full min-h-0 max-w-6xl flex-col overflow-hidden px-6 py-6 xl:px-8">
      <header className="flex shrink-0 flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl">Agents en direct</h1>
          <p className="mt-1 text-sm text-muted-foreground">Ils enquêtent et conseillent. Les règles décident, et vous validez.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">{proposals}{status}</div>
      </header>
      {problem && <div className="mt-6">{problem}</div>}
      {feed && (
        <>
          <section className="mt-5 shrink-0 rounded-2xl border border-border bg-background px-5 pb-3 pt-4">
            <AgentGraph agents={feed.agents} items={feed.items} pending={feed.pending} now={now} large />
          </section>
          <div className="mt-4 grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
            <Panel title="Notifications" hint="alertes, messages et propositions" count={notif.length}><Feed id="notifications" items={notif} fresh={fresh} now={now} dense /></Panel>
            <Panel title="Travail en direct" hint="constats et exécutions" count={work.length} className="hidden lg:flex"><Feed id="work" items={work} fresh={fresh} now={now} dense /></Panel>
          </div>
        </>
      )}
    </div>
  );
}

function Panel({ title, hint, count, className, children }: { title: string; hint: string; count: number; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("flex min-h-0 flex-col rounded-2xl border border-border bg-background", className)}>
      <h2 className="flex shrink-0 items-baseline gap-2 border-b border-border px-4 py-3 !font-sans text-sm font-semibold">
        {title} <span className="text-xs font-normal text-muted-foreground">{hint}</span>
        <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">{count}</span>
      </h2>
      <div className="flex min-h-0 flex-1 flex-col px-2 py-1.5">{children}</div>
    </section>
  );
}

/** Liste sans défilement : les plus récents en haut, ce qui ne tient pas s'efface en bas. */
function Feed({ id, items, fresh, now, dense }: { id: string; items: ActivityItem[]; fresh: Set<string>; now: number; dense?: boolean }) {
  return (
    <div data-feed={id} className="relative min-h-0 flex-1 overflow-hidden">
      <ol aria-live="polite" className={dense ? "divide-y divide-border/60" : "space-y-1"}>
        {items.length === 0 && <li className="px-2 py-3 text-sm text-muted-foreground">Rien pour l&apos;instant.</li>}
        {items.map((i) => {
          const who = i.agent ? (AGENT_NAMES[i.agent] ?? i.agent) : "Sentinelle";
          const tip = i.detail ? `${i.title} — ${i.detail}` : i.title;
          const body = dense ? (
            <>
              <span className={cn("size-2 shrink-0 rounded-full", DOT[i.tone])} />
              <span className={cn("min-w-0 flex-1 truncate text-[13px]", i.kind === "execution" && "font-mono text-xs text-muted-foreground")} title={tip}>
                {i.title}
                {i.detail && i.kind !== "finding" && <span className="font-sans text-muted-foreground"> · {i.detail}</span>}
              </span>
              <span className="hidden shrink-0 text-xs font-medium sm:inline" style={{ color: i.agent ? AGENT_COLORS[i.agent] : undefined }}>{who}</span>
              <span className="w-[4.5rem] shrink-0 text-right text-xs tabular-nums text-muted-foreground">{ago(i.at, now)}</span>
            </>
          ) : (
            <>
              <span className={cn("mt-[5px] size-2 shrink-0 rounded-full", DOT[i.tone])} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[11px] leading-tight text-muted-foreground">
                  <span className="truncate font-semibold" style={{ color: i.agent ? AGENT_COLORS[i.agent] : undefined }}>{who}</span>
                  <span className="ml-auto shrink-0 tabular-nums">{ago(i.at, now)}</span>
                </span>
                <span className="block truncate text-[13px] leading-snug" title={tip}>{i.title}</span>
              </span>
            </>
          );
          const cls = cn("flex gap-2.5 transition-colors", dense ? "items-center px-2 py-2" : "rounded-lg bg-card px-2 py-1.5", fresh.has(i.id) && "bg-emerald-50", i.link && "hover:bg-surface-2");
          return (
            <li key={i.id} data-kind={i.kind}>
              {i.link ? <Link href={i.link} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}
            </li>
          );
        })}
      </ol>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-background to-transparent" />
    </div>
  );
}
