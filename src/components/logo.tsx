import { cn } from "@/lib/utils";

/**
 * LOGO SENTINELLE — le cube (fichiers dans public/brand/) :
 * couleur (bleu #1a56cf + vert #0d9488), noir, et blanc pour les fonds sombres.
 * Le nom, en minuscules rondes, à côté.
 */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- petit logo statique, déjà optimisé
    <img
      src={inverted ? "/brand/sentinelle-mark-white.png" : "/brand/sentinelle-mark.png"}
      alt=""
      aria-hidden
      className={cn("h-7 w-auto shrink-0", className)}
    />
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
