import { cn } from "@/lib/utils";

/**
 * LOGO SENTINELLE — deux cercles qui se chevauchent : deux entreprises qui se
 * confirment l'une l'autre (le Réseau Sentinelle). Le nom, en minuscules rondes.
 * Couleurs : bleu action #1a56cf, vert vérifié #0d9488.
 */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 44 28" className={cn("h-7 w-auto shrink-0", className)} aria-hidden>
      <circle cx="14" cy="14" r="13" fill={inverted ? "#ffffff" : "#1a56cf"} />
      <circle cx="30" cy="14" r="13" fill={inverted ? "#5eead4" : "#0d9488"} fillOpacity={0.85} />
    </svg>
  );
}

export function Logo({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)} aria-label="Sentinelle">
      <LogoMark inverted={inverted} />
      <span className={cn("text-[22px] font-semibold leading-none tracking-[-0.03em]", inverted ? "text-white" : "text-slate-800")}>sentinelle</span>
    </div>
  );
}
