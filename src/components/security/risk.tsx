import { AlertTriangle, CheckCircle2, Info, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import { cn } from "@/components/ui";

export type Level = "none" | "low" | "medium" | "high" | "critical";

export const LEVEL_META: Record<Level, { label: string; chip: string; bar: string; banner: string; icon: typeof ShieldCheck }> = {
  none: { label: "Vérifié", chip: "bg-emerald-50 text-emerald-700", bar: "bg-emerald-500", banner: "bg-emerald-50 border-emerald-200 text-emerald-900", icon: ShieldCheck },
  low: { label: "Faible", chip: "bg-sky-50 text-sky-700", bar: "bg-sky-500", banner: "bg-sky-50 border-sky-200 text-sky-900", icon: ShieldCheck },
  medium: { label: "À vérifier", chip: "bg-amber-50 text-amber-800", bar: "bg-amber-500", banner: "bg-amber-50 border-amber-200 text-amber-900", icon: AlertTriangle },
  high: { label: "Risque élevé", chip: "bg-orange-50 text-orange-700", bar: "bg-orange-500", banner: "bg-orange-50 border-orange-200 text-orange-900", icon: ShieldAlert },
  critical: { label: "Critique", chip: "bg-red-50 text-red-700", bar: "bg-red-500", banner: "bg-red-50 border-red-200 text-red-900", icon: ShieldAlert },
};

export function RiskChip({ level, score, className }: { level: Level; score?: number | null; className?: string }) {
  const m = LEVEL_META[level];
  const Icon = m.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold", m.chip, className)}>
      <Icon className="h-3 w-3" />
      {m.label}
      {score != null && level !== "none" ? ` · ${score}` : ""}
    </span>
  );
}

const STEP_ICON = {
  pass: { icon: CheckCircle2, cls: "text-emerald-600" },
  info: { icon: Info, cls: "text-sky-600" },
  warn: { icon: AlertTriangle, cls: "text-amber-600" },
  fail: { icon: XCircle, cls: "text-red-600" },
} as const;

export function StepList({ steps }: { steps: { id: number; label: string; outcome: string }[] }) {
  return (
    <ul className="space-y-1.5">
      {steps.map((s) => {
        const meta = STEP_ICON[s.outcome as keyof typeof STEP_ICON] ?? STEP_ICON.info;
        const Icon = meta.icon;
        return (
          <li key={s.id} className="flex items-start gap-2 text-[13px] leading-snug">
            <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", meta.cls)} />
            <span>{s.label}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function DimensionBars({ novelty, pressure, stakes }: { novelty: number; pressure: number; stakes: number }) {
  const rows = [
    ["Nouveauté", novelty],
    ["Pression", pressure],
    ["Enjeu", stakes],
  ] as const;
  return (
    <div className="space-y-1.5">
      {rows.map(([label, v]) => (
        <div key={label} className="flex items-center gap-2 text-xs">
          <span className="w-20 text-slate-500">{label}</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/5">
            <div className={cn("h-full rounded-full", v >= 60 ? "bg-red-500" : v >= 30 ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${v}%` }} />
          </div>
          <span className="w-8 text-right tabular-nums text-slate-500">{v}</span>
        </div>
      ))}
    </div>
  );
}
