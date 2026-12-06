import { cn } from "@/lib/utils";

/** Mention « Made in France » avec le drapeau tricolore (couleurs officielles). */
export function MadeInFrance({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", inverted ? "text-white/90" : "text-slate-500", className)}>
      <span aria-hidden className={cn("flex h-3 w-[18px] overflow-hidden rounded-[2px]", inverted ? "ring-1 ring-white/30" : "ring-1 ring-slate-200")}>
        <span className="flex-1 bg-[#000091]" />
        <span className="flex-1 bg-white" />
        <span className="flex-1 bg-[#e1000f]" />
      </span>
      Made in France
    </span>
  );
}
