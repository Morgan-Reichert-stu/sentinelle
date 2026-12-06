"use client";

import { Check, Filter, Fingerprint, Landmark, Mail, MessageSquare, Radar, Scale, ScanSearch, UserCheck, Workflow, type LucideIcon } from "lucide-react";
import { cn } from "@/components/ui";
import { AGENT_COLORS, AGENT_NAMES, type ActivityItem } from "@/core/pool/activity-model";

type AgentState = { code: string; enabled: boolean; running: boolean; lastAt: string | null };

/** Schéma animé : le parcours d'un événement d'agent en agent, tel qu'il se déroule en ce moment. */
const W = 440;
const H = 250;
const NODES: { code: string; short: string; icon: LucideIcon; x: number; y: number }[] = [
  { code: "leader", short: "Chef", icon: Workflow, x: 34, y: 88 },
  { code: "triage", short: "Tri", icon: Filter, x: 104, y: 88 },
  { code: "email_analyst", short: "Mail", icon: Mail, x: 184, y: 24 },
  { code: "identity_verifier", short: "Identité", icon: Fingerprint, x: 184, y: 88 },
  { code: "payment_guard", short: "Paiements", icon: Landmark, x: 184, y: 152 },
  { code: "reviewer", short: "Relecteur", icon: ScanSearch, x: 264, y: 88 },
  { code: "rules", short: "Règles", icon: Scale, x: 336, y: 88 },
  { code: "you", short: "Vous", icon: UserCheck, x: 404, y: 88 },
  { code: "assistant", short: "Assistant", icon: MessageSquare, x: 34, y: 216 },
  { code: "watcher", short: "Veilleur", icon: Radar, x: 104, y: 216 },
];
const EDGES: [string, string][] = [
  ["leader", "triage"],
  ["triage", "email_analyst"], ["triage", "identity_verifier"], ["triage", "payment_guard"],
  ["email_analyst", "reviewer"], ["identity_verifier", "reviewer"], ["payment_guard", "reviewer"],
  ["reviewer", "rules"], ["rules", "you"],
];
/** Page de la console : même schéma, étalé en largeur (l'assistant et le veilleur à droite). */
const WIDE: Record<string, [number, number]> = {
  leader: [40, 90], triage: [150, 90], email_analyst: [285, 28], identity_verifier: [285, 90], payment_guard: [285, 152],
  reviewer: [420, 90], rules: [530, 90], you: [630, 90], assistant: [735, 52], watcher: [735, 128],
};
const HALF = 19; // demi-largeur d'une tuile

function layout(large?: boolean) {
  const w = large ? 780 : W;
  const h = large ? 186 : H;
  const pos = new Map(NODES.map((n) => [n.code, large ? { x: WIDE[n.code][0], y: WIDE[n.code][1] } : { x: n.x, y: n.y }]));
  const path = (from: string, to: string) => {
    const a = pos.get(from)!;
    const b = pos.get(to)!;
    const x1 = a.x + HALF, x2 = b.x - HALF, mid = (x1 + x2) / 2;
    return `M${x1},${a.y} C${mid},${a.y} ${mid},${b.y} ${x2},${b.y}`;
  };
  const divider = large ? { x1: 684, x2: 684, y1: 14, y2: 166 } : { x1: 12, x2: w - 12, y1: 186, y2: 186 };
  return { w, h, pos, path, divider };
}

export function AgentGraph({ agents, items, pending, now, large }: { agents: AgentState[]; items: ActivityItem[]; pending: number; now: number; large?: boolean }) {
  const { w, h, pos, path, divider } = layout(large);
  const state = new Map(agents.map((a) => [a.code, a]));
  const recent = (code: string) => {
    const at = state.get(code)?.lastAt;
    return !!at && now - new Date(at).getTime() < 90_000;
  };
  const running = (code: string) => state.get(code)?.running ?? false;
  const analysing = ["leader", "triage", "email_analyst", "identity_verifier", "payment_guard", "reviewer"].some(running);
  // Les règles et la personne ne sont pas des agents : « actives » quand le relecteur vient de finir
  const live = (code: string) => (code === "rules" ? !analysing && recent("reviewer") : code === "you" ? false : running(code));
  const done = (code: string) => (code === "rules" || code === "you" ? false : !running(code) && recent(code));
  const current = agents.find((a) => a.running);
  const currentLine = current ? items.find((i) => i.agent === current.code && (i.kind === "finding" || i.kind === "execution")) : null;

  return (
    <figure data-agent-graph className={cn("mx-auto w-full", large ? "max-w-[820px]" : "max-w-[560px]")}>
      <div className="relative w-full" style={{ aspectRatio: `${w} / ${h}` }}>
        <svg viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 size-full" aria-hidden>
          <line {...divider} className="stroke-border" strokeDasharray="3 4" />
          {EDGES.map(([from, to]) => {
            const d = path(from, to);
            const flowing = running(to) || (to === "rules" && live("rules")) || (to === "you" && live("rules"));
            const passed = !flowing && (done(to) || (to === "rules" && recent("reviewer")));
            return (
              <g key={`${from}-${to}`}>
                <path d={d} fill="none" strokeWidth={flowing ? 1.6 : 1.2} className={cn("transition-colors", flowing ? "stroke-emerald-500" : passed ? "stroke-emerald-300" : "stroke-slate-300")} />
                {flowing && (
                  <circle r="2.6" className="fill-emerald-600 motion-reduce:hidden">
                    <animateMotion dur="1.1s" repeatCount="indefinite" path={d} />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
        {NODES.map((n) => {
          const off = state.has(n.code) && !state.get(n.code)!.enabled;
          const on = live(n.code);
          const color = AGENT_COLORS[n.code] ?? "#334155";
          return (
            <div key={n.code} data-agent-node={n.code} data-running={on ? "1" : "0"} className={cn("absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center", off && "opacity-35")} style={{ left: `${(pos.get(n.code)!.x / w) * 100}%`, top: `${(pos.get(n.code)!.y / h) * 100}%` }} title={AGENT_NAMES[n.code] ?? n.short}>
              <span className={cn("relative flex size-[38px] items-center justify-center rounded-xl border bg-card transition-all duration-300", on ? "border-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.14)]" : "border-border")}>
                {on && <span className="absolute inset-0 animate-ping rounded-xl border border-emerald-400 opacity-60 motion-reduce:hidden" />}
                <n.icon className="size-[18px]" style={{ color: on || done(n.code) ? color : "#94a3b8" }} strokeWidth={1.75} />
                {done(n.code) && (
                  <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-background"><Check className="size-2.5" strokeWidth={3} /></span>
                )}
                {n.code === "you" && pending > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white ring-2 ring-background tabular-nums">{pending > 99 ? "99+" : pending}</span>
                )}
              </span>
              <span className={cn("mt-1 whitespace-nowrap text-[10px] font-medium leading-none", on ? "text-foreground" : "text-muted-foreground")}>{n.short}</span>
            </div>
          );
        })}
      </div>
      <figcaption className={cn("mt-1 truncate text-xs leading-snug text-muted-foreground", large && "text-center text-[13px]")} aria-live="polite">
        {current ? (
          <>
            <span className="font-semibold" style={{ color: AGENT_COLORS[current.code] }}>{AGENT_NAMES[current.code] ?? current.code}</span>
            {currentLine ? <> · {currentLine.title}</> : <> · au travail</>}
          </>
        ) : live("rules") ? (
          "Analyse terminée : les règles ont rendu leur score. À vous de décider."
        ) : (
          "En veille. Le schéma s'anime dès qu'un mail, un virement, une facture ou un IBAN arrive."
        )}
      </figcaption>
    </figure>
  );
}
