import { cn } from "@/lib/utils";

/**
 * LOGO SENTINELLE — l'Hexagone à serrure (fichiers SVG dans public/brand/) :
 * l'Hexagone (la France) fait de segments distincts (les entreprises du réseau),
 * une touche rouge, et la serrure au centre (la sécurité).
 * Versions : couleur, noir, blanc (fonds sombres). PNG régénérés par scripts/make-icons.ts.
 * Le nom, en minuscules rondes, à côté.
 */
export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- petit logo statique, déjà optimisé
    <img
      src={inverted ? "/brand/sentinelle-mark-white.svg" : "/brand/sentinelle-mark.svg"}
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
