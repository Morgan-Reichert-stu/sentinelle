import { BadgeCheck, ShieldQuestion } from "lucide-react";
import { LEVELS } from "@/core/network/levels";
import { cn } from "@/components/ui";

const TONES = [
  "bg-slate-100 text-slate-600",
  "bg-sky-50 text-sky-700 ring-sky-200",
  "bg-brand-50 text-brand-700 ring-brand-200",
  "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "bg-emerald-600 text-white ring-emerald-600",
];

/** Badge « Certifié Sentinelle — niveau N ». */
export function LevelBadge({ level, size = "sm", className }: { level: number; size?: "sm" | "md"; className?: string }) {
  const l = LEVELS[Math.max(0, Math.min(4, level))];
  const Icon = level > 0 ? BadgeCheck : ShieldQuestion;
  return (
    <span
      title={l.description}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset ring-transparent",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        TONES[level] ?? TONES[0],
        className,
      )}
    >
      <Icon className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} />
      {level > 0 ? `Certifiée · ${l.short}` : l.short}
    </span>
  );
}

/** Barre de progression des 4 niveaux. */
export function LevelProgress({ level }: { level: number }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4].map((n) => (
        <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= level ? "bg-emerald-500" : "bg-slate-200")} />
      ))}
    </div>
  );
}
